"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { NowPlayingResponse, NowPlayingTrack } from "@/lib/spotify-types";
import {
  favoriteMutationResponseSchema,
  nowPlayingResponseSchema,
  skipResponseSchema,
} from "@/lib/spotify-types";

const POLL_INTERVAL_MS = 5000;
const ERROR_RETRY_MS = 30_000;
const TRACK_END_BUFFER_MS = 1000;
const MIN_REFRESH_DELAY_MS = 1000;
const POST_SKIP_SETTLE_MS = 500;
const MS_PER_SECOND = 1000;
const DEFAULT_RETRY_AFTER_SECONDS = 5;
const HTTP_UNAUTHORIZED = 401;
const HTTP_TOO_MANY_REQUESTS = 429;

const SESSION_EXPIRED_MESSAGE =
  "Your Spotify session expired. Please sign in again.";

/**
 * UI state for the now-playing view.
 */
export type NowPlayingViewState =
  | { kind: "loading" }
  | { kind: "ready"; data: NowPlayingResponse }
  | { kind: "unauthorized"; message: string }
  | { kind: "error"; message: string };

const computeNextRefreshMs = (data: NowPlayingResponse) => {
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

const parseRetryAfterMs = (response: Response) => {
  const header = response.headers.get("retry-after");

  if (header === null || header === "") {
    return DEFAULT_RETRY_AFTER_SECONDS * MS_PER_SECOND;
  }

  const seconds = Math.trunc(Number(header));

  if (Number.isFinite(seconds) && seconds > 0) {
    return seconds * MS_PER_SECOND;
  }

  return DEFAULT_RETRY_AFTER_SECONDS * MS_PER_SECOND;
};

/**
 * Polls Spotify playback state every few seconds and handles favorite toggles and skips.
 *
 * @returns View state, mutation state, status note, and control handlers.
 */
export const useNowPlaying = () => {
  const [view, setView] = useState<NowPlayingViewState>({ kind: "loading" });
  const [isMutating, setIsMutating] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryAfterUntilRef = useRef<number>(0);
  const requestSeqRef = useRef<number>(0);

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

  const fetchNowPlaying = useCallback(async () => {
    if (document.visibilityState !== "visible") {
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

    try {
      const response = await fetch("/api/spotify/now-playing", {
        cache: "no-store",
      });

      if (requestId !== requestSeqRef.current) {
        return;
      }

      if (response.status === HTTP_UNAUTHORIZED) {
        setView({
          kind: "unauthorized",
          message: SESSION_EXPIRED_MESSAGE,
        });

        return;
      }

      if (response.status === HTTP_TOO_MANY_REQUESTS) {
        const retryMs = parseRetryAfterMs(response);
        retryAfterUntilRef.current = Date.now() + retryMs;
        setNote("Spotify rate limit reached. Waiting before refreshing.");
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
          message: "Received an unexpected response from Spotyfav.",
        });
        scheduleRefresh(ERROR_RETRY_MS);

        return;
      }

      setView({ data: parsed.data, kind: "ready" });
      scheduleRefresh(computeNextRefreshMs(parsed.data));
    } catch {
      if (requestId !== requestSeqRef.current) {
        return;
      }

      setView({
        kind: "error",
        message: "Could not reach Spotyfav. Check your connection and retry.",
      });
    }
  }, [clearScheduledRefresh, scheduleRefresh]);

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

  const toggleFavorite = async (track: NowPlayingTrack) => {
    if (isMutating) {
      return;
    }

    const nextFavorite = !track.isFavorite;
    setIsMutating(true);
    setNote(null);

    setView({
      data: {
        status: "track",
        track: { ...track, isFavorite: nextFavorite },
      },
      kind: "ready",
    });

    try {
      const response = await fetch("/api/spotify/favorites", {
        body: JSON.stringify({ trackId: track.id }),
        headers: { "Content-Type": "application/json" },
        method: nextFavorite ? "PUT" : "DELETE",
      });

      if (response.status === HTTP_UNAUTHORIZED) {
        setView({
          kind: "unauthorized",
          message: SESSION_EXPIRED_MESSAGE,
        });
        setIsMutating(false);

        return;
      }

      if (response.status === HTTP_TOO_MANY_REQUESTS) {
        const retryMs = parseRetryAfterMs(response);
        retryAfterUntilRef.current = Date.now() + retryMs;
        setView({ data: { status: "track", track }, kind: "ready" });
        setNote("Spotify rate limit reached. Try again shortly.");
        setIsMutating(false);

        return;
      }

      if (!response.ok) {
        setView({ data: { status: "track", track }, kind: "ready" });
        setNote("Could not update your favorites. Please try again.");
        setIsMutating(false);

        return;
      }

      const parsed = favoriteMutationResponseSchema.safeParse(
        await response.json()
      );

      if (parsed.success && parsed.data.skipWarning !== undefined) {
        setNote(parsed.data.skipWarning);
      }

      if (parsed.success && parsed.data.skipped === true) {
        scheduleRefresh(POST_SKIP_SETTLE_MS);
      } else {
        void fetchNowPlaying();
      }
    } catch {
      setView({ data: { status: "track", track }, kind: "ready" });
      setNote("Could not update your favorites. Please try again.");
    }

    setIsMutating(false);
  };

  const skipToNext = async () => {
    if (isMutating) {
      return;
    }

    setIsMutating(true);
    setNote(null);

    try {
      const response = await fetch("/api/spotify/next", { method: "POST" });

      if (response.status === HTTP_UNAUTHORIZED) {
        setView({
          kind: "unauthorized",
          message: SESSION_EXPIRED_MESSAGE,
        });
        setIsMutating(false);

        return;
      }

      if (response.status === HTTP_TOO_MANY_REQUESTS) {
        const retryMs = parseRetryAfterMs(response);
        retryAfterUntilRef.current = Date.now() + retryMs;
        setNote("Spotify rate limit reached. Try again shortly.");
        setIsMutating(false);

        return;
      }

      const parsed = response.ok
        ? skipResponseSchema.safeParse(await response.json())
        : null;

      if (parsed?.success === true && parsed.data.skipped) {
        scheduleRefresh(POST_SKIP_SETTLE_MS);
      } else {
        setNote(
          parsed?.data?.skipWarning ?? "Could not skip to the next song."
        );
      }
    } catch {
      setNote("Could not skip to the next song. Please try again.");
    }

    setIsMutating(false);
  };

  return {
    clearScheduledRefresh,
    isMutating,
    note,
    skipToNext,
    toggleFavorite,
    view,
    refresh: fetchNowPlaying,
  };
};
