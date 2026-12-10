"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { z } from "zod";

import { useFavoritesIndex } from "@/components/use-favorites-index";
import {
  HTTP_STATUS,
  parseRetryAfterSeconds,
  SESSION_EXPIRED_MESSAGE,
} from "@/lib/http";
import type {
  NowPlayingResponse,
  NowPlayingState,
  NowPlayingTrack,
} from "@/lib/spotify-types";
import {
  favoriteMutationResponseSchema,
  KNOWN_TRACK_ID_PARAM,
  nowPlayingResponseSchema,
  skipResponseSchema,
  startPlaybackResponseSchema,
} from "@/lib/spotify-types";

const NOW_PLAYING_URL = "/api/spotify/now-playing";
const POLL_INTERVAL_MS = 3000;
const ERROR_RETRY_MS = 30_000;
const TRACK_END_BUFFER_MS = 1000;
const MIN_REFRESH_DELAY_MS = 1000;
const POST_SKIP_SETTLE_MS = 500;
const POST_PLAY_SETTLE_MS = 1500;
const MS_PER_SECOND = 1000;
const KNOWN_FAVORITE_TRUST_MS = 30_000;

/**
 * UI state for the now-playing view.
 */
export type NowPlayingViewState =
  | { kind: "loading" }
  | { kind: "ready"; data: NowPlayingState }
  | { kind: "unauthorized"; message: string }
  | { kind: "error"; message: string };

interface Note {
  clearsOn: "next-poll" | "track-change";
  message: string;
}

const MUTATION_RATE_LIMIT_NOTE: Note = {
  clearsOn: "next-poll",
  message: "Spotify rate limit reached. Try again shortly.",
};

const POLL_RATE_LIMIT_NOTE: Note = {
  clearsOn: "next-poll",
  message: "Spotify rate limit reached. Waiting before refreshing.",
};

const warningNote = (message: string) =>
  ({ clearsOn: "track-change", message }) satisfies Note;

interface KnownFavorite {
  checkedAt: number;
  favoriteTrackIds: string[];
  isFavorite: boolean;
  trackId: string;
}

type MutationResult<T> =
  | { status: "ok"; data: T }
  | { status: "unauthorized" }
  | { status: "rate-limited"; retryMs: number }
  | { status: "failed" };

const FAILED_RESULT = { status: "failed" } as const;

interface MutationConfig<T> {
  applyOptimisticUpdate?: () => void;
  failureMessage: string;
  handleSuccessAndGetRefreshDelayMs: (data: T) => number;
  request: () => Promise<Response>;
  revertOptimisticUpdate?: () => void;
  schema: z.ZodType<T>;
}

const computeNextRefreshMs = (data: NowPlayingState) => {
  if (data.status !== "track" || !data.track.isPlaying) {
    return POLL_INTERVAL_MS;
  }

  const remainingMs = data.track.durationMs - data.track.progressMs;

  if (remainingMs <= 0) {
    return MIN_REFRESH_DELAY_MS;
  }

  return Math.min(
    POLL_INTERVAL_MS,
    Math.max(MIN_REFRESH_DELAY_MS, remainingMs + TRACK_END_BUFFER_MS)
  );
};

const toKnownFavorite = (
  trackId: string,
  isFavorite: boolean,
  favoriteTrackIds: string[]
) =>
  ({
    checkedAt: Date.now(),
    favoriteTrackIds,
    isFavorite,
    trackId,
  }) satisfies KnownFavorite;

const parseRetryAfterMs = (response: Response) =>
  parseRetryAfterSeconds(response) * MS_PER_SECOND;

const getTrackId = (view: NowPlayingViewState) =>
  view.kind === "ready" && view.data.status === "track"
    ? view.data.track.id
    : null;

const buildNowPlayingUrl = (known: KnownFavorite | null) => {
  if (
    known === null ||
    Date.now() - known.checkedAt >= KNOWN_FAVORITE_TRUST_MS
  ) {
    return NOW_PLAYING_URL;
  }

  const query = new URLSearchParams({ [KNOWN_TRACK_ID_PARAM]: known.trackId });

  return `${NOW_PLAYING_URL}?${query.toString()}`;
};

const fillInSkippedFavoriteStatus = (
  data: NowPlayingResponse,
  known: KnownFavorite | null
) => {
  if (data.status !== "track") {
    return data satisfies NowPlayingState;
  }

  const knownMatch = known?.trackId === data.track.id ? known : null;
  const isFavorite = data.track.isFavorite ?? knownMatch?.isFavorite ?? null;

  const favoriteTrackIds =
    data.track.favoriteTrackIds ?? knownMatch?.favoriteTrackIds ?? null;

  if (isFavorite === null || favoriteTrackIds === null) {
    return null;
  }

  return {
    status: "track",
    track: { ...data.track, favoriteTrackIds, isFavorite },
  } satisfies NowPlayingState;
};

const withSavedReleases = (
  view: NowPlayingViewState,
  getSavedTrackIds: (isrc: string | null) => readonly string[]
) => {
  if (view.kind !== "ready" || view.data.status !== "track") {
    return view;
  }

  const { track } = view.data;
  const savedReleaseIds = getSavedTrackIds(track.isrc);

  if (savedReleaseIds.length === 0) {
    return view;
  }

  const favoriteTrackIds = [
    ...new Set([...track.favoriteTrackIds, ...savedReleaseIds]),
  ];

  return {
    data: {
      status: "track",
      track: { ...track, isFavorite: true, favoriteTrackIds },
    },
    kind: "ready",
  } satisfies NowPlayingViewState;
};

const sendMutation = async <T>(
  request: () => Promise<Response>,
  schema: z.ZodType<T>
) => {
  try {
    const response = await request();

    if (response.status === HTTP_STATUS.UNAUTHORIZED) {
      return { status: "unauthorized" } satisfies MutationResult<T>;
    }

    if (response.status === HTTP_STATUS.TOO_MANY_REQUESTS) {
      return {
        retryMs: parseRetryAfterMs(response),
        status: "rate-limited",
      } satisfies MutationResult<T>;
    }

    const parsed = response.ok ? schema.safeParse(await response.json()) : null;

    if (parsed?.success !== true) {
      return FAILED_RESULT satisfies MutationResult<T>;
    }

    return { data: parsed.data, status: "ok" } satisfies MutationResult<T>;
  } catch {
    return FAILED_RESULT satisfies MutationResult<T>;
  }
};

/**
 * Polls Spotify playback state every few seconds and handles favorite toggles, skips,
 * and starting playback of the user's favorites.
 *
 * @returns View state, mutation state, status note, and control handlers.
 */
export const useNowPlaying = () => {
  const { getSavedTrackIds, recordAdded, recordRemoved } = useFavoritesIndex();
  const [view, setView] = useState<NowPlayingViewState>({ kind: "loading" });
  const [isMutating, setIsMutating] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryAfterUntilRef = useRef<number>(0);
  const requestSeqRef = useRef<number>(0);
  const isMutatingRef = useRef(false);
  const knownFavoriteRef = useRef<KnownFavorite | null>(null);
  const shownTrackIdRef = useRef<string | null>(null);

  const refreshRef = useRef<() => Promise<void>>(async () => {
    await Promise.resolve();
  });

  const clearScheduledRefresh = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleRefresh = useCallback(
    (delayMs: number) => {
      clearScheduledRefresh();

      if (document.visibilityState !== "visible") {
        return;
      }

      timerRef.current = setTimeout(() => {
        void refreshRef.current();
      }, delayMs);
    },
    [clearScheduledRefresh]
  );

  const showPolledView = useCallback((next: NowPlayingViewState) => {
    const trackId = getTrackId(next);
    const trackChanged = trackId !== shownTrackIdRef.current;
    shownTrackIdRef.current = trackId;

    setView(next);
    setNote((current) =>
      trackChanged || current?.clearsOn === "next-poll" ? null : current
    );
  }, []);

  const fetchNowPlaying = useCallback(async () => {
    const isPausedForMutation = isMutatingRef.current;

    if (document.visibilityState !== "visible" || isPausedForMutation) {
      return;
    }

    const now = Date.now();

    if (now < retryAfterUntilRef.current) {
      scheduleRefresh(retryAfterUntilRef.current - now);

      return;
    }

    clearScheduledRefresh();
    const requestId = requestSeqRef.current + 1;
    requestSeqRef.current = requestId;
    const known = knownFavoriteRef.current;

    try {
      const response = await fetch(buildNowPlayingUrl(known), {
        cache: "no-store",
      });

      if (requestId !== requestSeqRef.current) {
        return;
      }

      if (response.status === HTTP_STATUS.UNAUTHORIZED) {
        setView({ kind: "unauthorized", message: SESSION_EXPIRED_MESSAGE });

        return;
      }

      if (response.status === HTTP_STATUS.TOO_MANY_REQUESTS) {
        const retryMs = parseRetryAfterMs(response);
        retryAfterUntilRef.current = Date.now() + retryMs;
        setNote(POLL_RATE_LIMIT_NOTE);
        scheduleRefresh(retryMs);

        return;
      }

      if (!response.ok) {
        setView({
          kind: "error",
          message: "Could not load what is currently playing on Spotify.",
        });
        scheduleRefresh(ERROR_RETRY_MS);

        return;
      }

      const parsed = nowPlayingResponseSchema.safeParse(await response.json());

      if (!parsed.success) {
        setView({
          kind: "error",
          message: "Received an unexpected response from Spotydebt.",
        });
        scheduleRefresh(ERROR_RETRY_MS);

        return;
      }

      const data = fillInSkippedFavoriteStatus(parsed.data, known);

      if (data === null) {
        knownFavoriteRef.current = null;
        scheduleRefresh(0);

        return;
      }

      const serverCheckedFavorite =
        parsed.data.status === "track" && parsed.data.track.isFavorite !== null;

      if (serverCheckedFavorite && data.status === "track") {
        knownFavoriteRef.current = toKnownFavorite(
          data.track.id,
          data.track.isFavorite,
          data.track.favoriteTrackIds
        );
      }

      showPolledView({ data, kind: "ready" });
      scheduleRefresh(computeNextRefreshMs(data));
    } catch {
      if (requestId !== requestSeqRef.current) {
        return;
      }

      setView({
        kind: "error",
        message: "Could not reach Spotydebt. Check your connection and retry.",
      });
      scheduleRefresh(ERROR_RETRY_MS);
    }
  }, [clearScheduledRefresh, scheduleRefresh, showPolledView]);

  useEffect(() => {
    refreshRef.current = fetchNowPlaying;
    scheduleRefresh(0);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void fetchNowPlaying();
      } else {
        clearScheduledRefresh();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearScheduledRefresh();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [clearScheduledRefresh, fetchNowPlaying, scheduleRefresh]);

  const runMutation = async <T>(config: MutationConfig<T>) => {
    if (isMutatingRef.current) {
      return;
    }

    isMutatingRef.current = true;
    setIsMutating(true);
    setNote(null);
    clearScheduledRefresh();
    const ignoreInFlightPollId = requestSeqRef.current + 1;
    requestSeqRef.current = ignoreInFlightPollId;
    config.applyOptimisticUpdate?.();

    const result = await sendMutation(config.request, config.schema);
    let nextRefreshMs: number | null = POLL_INTERVAL_MS;

    if (result.status === "ok") {
      nextRefreshMs = config.handleSuccessAndGetRefreshDelayMs(result.data);
    } else if (result.status === "unauthorized") {
      setView({ kind: "unauthorized", message: SESSION_EXPIRED_MESSAGE });
      nextRefreshMs = null;
    } else if (result.status === "rate-limited") {
      config.revertOptimisticUpdate?.();
      retryAfterUntilRef.current = Date.now() + result.retryMs;
      setNote(MUTATION_RATE_LIMIT_NOTE);
    } else {
      config.revertOptimisticUpdate?.();
      setNote(warningNote(config.failureMessage));
    }

    isMutatingRef.current = false;
    setIsMutating(false);

    if (nextRefreshMs !== null) {
      scheduleRefresh(nextRefreshMs);
    }
  };

  const toggleFavorite = async (track: NowPlayingTrack) => {
    const nextFavorite = !track.isFavorite;

    await runMutation({
      applyOptimisticUpdate: () => {
        if (nextFavorite) {
          recordAdded(track.id, track.isrc);
        } else {
          recordRemoved(track.favoriteTrackIds);
        }

        setView({
          data: {
            status: "track",
            track: {
              ...track,
              favoriteTrackIds: nextFavorite ? [track.id] : [],
              isFavorite: nextFavorite,
            },
          },
          kind: "ready",
        });
      },
      failureMessage: "Could not update your favorites. Please try again.",
      handleSuccessAndGetRefreshDelayMs: (data) => {
        knownFavoriteRef.current = toKnownFavorite(
          track.id,
          data.isFavorite,
          data.isFavorite ? [track.id] : []
        );

        if (data.skipWarning !== undefined) {
          setNote(warningNote(data.skipWarning));
        }

        return data.skipped === true ? POST_SKIP_SETTLE_MS : 0;
      },
      request: async () =>
        await fetch("/api/spotify/favorites", {
          body: JSON.stringify({
            favoriteTrackIds: track.favoriteTrackIds,
            trackId: track.id,
          }),
          headers: { "Content-Type": "application/json" },
          method: nextFavorite ? "PUT" : "DELETE",
        }),
      revertOptimisticUpdate: () => {
        if (nextFavorite) {
          recordRemoved([track.id]);
        } else {
          for (const id of track.favoriteTrackIds) {
            recordAdded(id, track.isrc);
          }
        }

        setView({ data: { status: "track", track }, kind: "ready" });
      },
      schema: favoriteMutationResponseSchema,
    });
  };

  const skipToNext = async () => {
    await runMutation({
      failureMessage: "Could not skip to the next song. Please try again.",
      handleSuccessAndGetRefreshDelayMs: (data) => {
        if (data.skipped) {
          return POST_SKIP_SETTLE_MS;
        }

        setNote(
          warningNote(data.skipWarning ?? "Could not skip to the next song.")
        );

        return POLL_INTERVAL_MS;
      },
      request: async () => await fetch("/api/spotify/next", { method: "POST" }),
      schema: skipResponseSchema,
    });
  };

  const playFavorites = async () => {
    await runMutation({
      failureMessage:
        "Could not start playing your favorites. Please try again.",
      handleSuccessAndGetRefreshDelayMs: (data) => {
        if (data.started) {
          return POST_PLAY_SETTLE_MS;
        }

        setNote(
          warningNote(data.warning ?? "Could not start playing your favorites.")
        );

        return POLL_INTERVAL_MS;
      },
      request: async () =>
        await fetch("/api/spotify/play-favorites", { method: "POST" }),
      schema: startPlaybackResponseSchema,
    });
  };

  const viewWithSavedReleases = withSavedReleases(view, getSavedTrackIds);

  return {
    note: note?.message ?? null,
    refresh: fetchNowPlaying,
    view: viewWithSavedReleases,
    clearScheduledRefresh,
    isMutating,
    playFavorites,
    skipToNext,
    toggleFavorite,
  };
};
