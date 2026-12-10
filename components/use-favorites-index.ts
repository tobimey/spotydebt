"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";

import { HTTP_STATUS, parseRetryAfterSeconds } from "@/lib/http";
import type { FavoritesIndexPage } from "@/lib/spotify-types";
import {
  FAVORITES_INDEX_OFFSET_PARAM,
  favoritesIndexPageSchema,
} from "@/lib/spotify-types";

const FAVORITES_INDEX_URL = "/api/spotify/favorites-index";
const STORAGE_KEY = "spotydebt:favorites-index:v1";
const FULL_REBUILD_INTERVAL_MS = 24 * 60 * 60 * 1000;
const PAGE_DELAY_MS = 250;
const MS_PER_SECOND = 1000;

const storedIndexSchema = z.object({
  builtAt: z.number(),
  ownerId: z.string(),
  tracks: z.array(z.tuple([z.string(), z.string()])),
});

type StoredIndex = z.infer<typeof storedIndexSchema>;

type FavoritesIndex = ReadonlyMap<string, ReadonlySet<string>>;

type IndexEntries = FavoritesIndexPage["items"];

type IndexChange =
  | { kind: "add"; entry: IndexEntries[number] }
  | { kind: "remove"; ids: readonly string[] };

type PageResult =
  | { status: "ok"; page: FavoritesIndexPage }
  | { status: "rate-limited"; retryMs: number }
  | { status: "failed" };

interface SyncRun {
  builtAt: number;
  changes: IndexChange[];
  collected: FavoritesIndex;
  isFullRebuild: boolean;
  knownIndex: FavoritesIndex;
  storedOwnerId: string | null;
}

const EMPTY_INDEX: FavoritesIndex = new Map();

const mergeEntries = (index: FavoritesIndex, entries: IndexEntries) => {
  const next = new Map(index);

  for (const { id, isrc } of entries) {
    const ids = new Set(next.get(isrc));
    ids.add(id);
    next.set(isrc, ids);
  }

  return next;
};

const removeIds = (index: FavoritesIndex, ids: readonly string[]) => {
  const removed = new Set(ids);
  const next = new Map<string, ReadonlySet<string>>();

  for (const [isrc, savedIds] of index) {
    const kept = new Set([...savedIds].filter((id) => !removed.has(id)));

    if (kept.size > 0) {
      next.set(isrc, kept);
    }
  }

  return next;
};

const applyChange = (index: FavoritesIndex, change: IndexChange) =>
  change.kind === "add"
    ? mergeEntries(index, [change.entry])
    : removeIds(index, change.ids);

const applyChanges = (index: FavoritesIndex, changes: IndexChange[]) => {
  let next = index;

  for (const change of changes) {
    next = applyChange(next, change);
  }

  return next;
};

const indexFromTracks = (tracks: StoredIndex["tracks"]) =>
  mergeEntries(
    EMPTY_INDEX,
    tracks.map(([id, isrc]) => ({ id, isrc }))
  );

const indexFromStored = (stored: StoredIndex | null) =>
  stored === null ? EMPTY_INDEX : indexFromTracks(stored.tracks);

const tracksFromIndex = (index: FavoritesIndex) =>
  [...index].flatMap(([isrc, ids]) =>
    [...ids].map((id) => [id, isrc] satisfies [string, string])
  );

const containsAnyEntry = (index: FavoritesIndex, entries: IndexEntries) =>
  entries.some(({ id, isrc }) => index.get(isrc)?.has(id) === true);

const readStoredIndex = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (raw === null) {
      return null;
    }

    const parsed = storedIndexSchema.safeParse(JSON.parse(raw));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

const writeStoredIndex = (stored: StoredIndex) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

    return true;
  } catch {
    return false;
  }
};

/**
 * Deletes the favorites index stored in this browser, for example on sign-out.
 *
 * @returns Whether the stored index could be deleted.
 */
export const clearStoredFavoritesIndex = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);

    return true;
  } catch {
    return false;
  }
};

const fetchIndexPage = async (offset: number) => {
  try {
    const query = new URLSearchParams({
      [FAVORITES_INDEX_OFFSET_PARAM]: String(offset),
    });

    const response = await fetch(`${FAVORITES_INDEX_URL}?${query.toString()}`, {
      cache: "no-store",
    });

    if (response.status === HTTP_STATUS.TOO_MANY_REQUESTS) {
      return {
        retryMs: parseRetryAfterSeconds(response) * MS_PER_SECOND,
        status: "rate-limited",
      } satisfies PageResult;
    }

    const parsed = response.ok
      ? favoritesIndexPageSchema.safeParse(await response.json())
      : null;

    if (parsed?.success !== true) {
      return { status: "failed" } satisfies PageResult;
    }

    return { page: parsed.data, status: "ok" } satisfies PageResult;
  } catch {
    return { status: "failed" } satisfies PageResult;
  }
};

const isStale = (stored: StoredIndex | null) =>
  stored === null || Date.now() - stored.builtAt >= FULL_REBUILD_INTERVAL_MS;

/**
 * Keeps an index of the user's favorites by ISRC, so a song counts as a favorite
 * even when the user saved a different release of the same recording (Spotify often
 * lists the same album more than once under different track IDs).
 *
 * The index is stored in this browser. It is rebuilt from scratch once a day and
 * otherwise topped up with only the newest favorites on each visit.
 *
 * @returns Saved track IDs for an ISRC, and handlers to record adds and removals.
 */
export const useFavoritesIndex = () => {
  const [index, setIndex] = useState<FavoritesIndex>(() =>
    indexFromStored(readStoredIndex())
  );

  const indexRef = useRef<FavoritesIndex>(index);
  const ownerIdRef = useRef<string | null>(null);
  const builtAtRef = useRef(0);
  const runRef = useRef<SyncRun | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadPageRef = useRef<(offset: number) => Promise<void>>(async () => {
    await Promise.resolve();
  });

  const showIndex = useCallback((next: FavoritesIndex) => {
    indexRef.current = next;
    setIndex(next);
  }, []);

  const persistIndex = useCallback((next: FavoritesIndex) => {
    if (ownerIdRef.current !== null) {
      writeStoredIndex({
        builtAt: builtAtRef.current,
        ownerId: ownerIdRef.current,
        tracks: tracksFromIndex(next),
      });
    }
  }, []);

  const clearScheduledLoad = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleLoadPage = useCallback(
    (offset: number, delayMs: number) => {
      clearScheduledLoad();
      timerRef.current = setTimeout(() => {
        void loadPageRef.current(offset);
      }, delayMs);
    },
    [clearScheduledLoad]
  );

  const finishRun = useCallback(
    (run: SyncRun) => {
      runRef.current = null;
      builtAtRef.current = run.builtAt;
      const final = applyChanges(run.collected, run.changes);
      showIndex(final);
      persistIndex(final);
    },
    [persistIndex, showIndex]
  );

  const acceptPage = useCallback(
    (run: SyncRun, page: FavoritesIndexPage) => {
      if (run.storedOwnerId !== null && page.ownerId !== run.storedOwnerId) {
        run.storedOwnerId = null;
        run.isFullRebuild = true;
        run.builtAt = Date.now();
        run.collected = EMPTY_INDEX;
        run.knownIndex = EMPTY_INDEX;
        showIndex(EMPTY_INDEX);
      }

      ownerIdRef.current = page.ownerId;

      const reachedKnownFavorites =
        !run.isFullRebuild && containsAnyEntry(run.knownIndex, page.items);

      run.collected = mergeEntries(run.collected, page.items);
      showIndex(mergeEntries(indexRef.current, page.items));

      return reachedKnownFavorites ? null : page.nextOffset;
    },
    [showIndex]
  );

  const loadPage = useCallback(
    async (offset: number) => {
      const run = runRef.current;

      if (run === null) {
        return;
      }

      const result = await fetchIndexPage(offset);

      if (runRef.current !== run) {
        return;
      }

      if (result.status === "failed") {
        runRef.current = null;

        return;
      }

      if (result.status === "rate-limited") {
        scheduleLoadPage(offset, result.retryMs);

        return;
      }

      const nextOffset = acceptPage(run, result.page);

      if (nextOffset === null) {
        finishRun(run);

        return;
      }

      scheduleLoadPage(nextOffset, PAGE_DELAY_MS);
    },
    [acceptPage, finishRun, scheduleLoadPage]
  );

  useEffect(() => {
    loadPageRef.current = loadPage;
    const stored = readStoredIndex();
    const storedIndex = indexFromStored(stored);
    const isFullRebuild = isStale(stored);
    ownerIdRef.current = stored?.ownerId ?? null;
    builtAtRef.current = stored?.builtAt ?? 0;

    runRef.current = {
      builtAt: isFullRebuild ? Date.now() : builtAtRef.current,
      changes: [],
      collected: isFullRebuild ? EMPTY_INDEX : storedIndex,
      knownIndex: storedIndex,
      storedOwnerId: stored?.ownerId ?? null,
      isFullRebuild,
    };
    scheduleLoadPage(0, 0);

    return () => {
      runRef.current = null;
      clearScheduledLoad();
    };
  }, [clearScheduledLoad, loadPage, scheduleLoadPage]);

  const recordChange = useCallback(
    (change: IndexChange) => {
      runRef.current?.changes.push(change);
      const next = applyChange(indexRef.current, change);
      showIndex(next);
      persistIndex(next);
    },
    [persistIndex, showIndex]
  );

  const getSavedTrackIds = useCallback(
    (isrc: string | null) =>
      isrc === null ? [] : [...(index.get(isrc) ?? [])],
    [index]
  );

  const recordAdded = useCallback(
    (id: string, isrc: string | null) => {
      if (isrc !== null) {
        recordChange({ entry: { id, isrc }, kind: "add" });
      }
    },
    [recordChange]
  );

  const recordRemoved = useCallback(
    (ids: readonly string[]) => {
      recordChange({ ids, kind: "remove" });
    },
    [recordChange]
  );

  return { getSavedTrackIds, recordAdded, recordRemoved };
};
