import "server-only";
import { z } from "zod";

import { auth } from "@/lib/auth";
import type {
  FavoriteMutationResponse,
  NowPlayingResponse,
  SkipResponse,
} from "@/lib/spotify-types";

const SPOTIFY_API_BASE = "https://api.spotify.com/v1";
const DEFAULT_RETRY_AFTER_SECONDS = 5;

const HTTP_NO_CONTENT = 204;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_BAD_GATEWAY = 502;

const spotifyImageSchema = z.object({
  url: z.string().optional(),
});

const spotifyArtistSchema = z.object({
  name: z.string().optional(),
});

const spotifyTrackItemSchema = z.object({
  album: z
    .object({
      images: z.array(spotifyImageSchema).optional(),
      name: z.string().optional(),
    })
    .optional(),
  artists: z.array(spotifyArtistSchema).optional(),
  duration_ms: z.number().optional(),
  id: z.string().optional(),
  name: z.string().optional(),
  type: z.string().optional(),
});

const spotifyCurrentlyPlayingSchema = z.object({
  currently_playing_type: z.string().optional(),
  is_playing: z.boolean().optional(),
  item: spotifyTrackItemSchema.nullable().optional(),
  progress_ms: z.number().nullable().optional(),
});

const spotifyContainsSchema = z.array(z.boolean()).min(1);

/**
 * Error thrown when a Spotify Web API request fails.
 */
export class SpotifyApiError extends Error {
  readonly retryAfterSeconds: number | undefined;
  readonly status: number;

  /**
   * Creates a Spotify API error with HTTP status and optional rate-limit delay.
   *
   * @param message - Human-readable error message.
   * @param status - HTTP status returned by Spotify.
   * @param retryAfterSeconds - Optional Retry-After duration in seconds for 429 responses.
   */
  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.name = "SpotifyApiError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const parseRetryAfterSeconds = (response: Response) => {
  const header = response.headers.get("retry-after");

  if (header === null || header === "") {
    return DEFAULT_RETRY_AFTER_SECONDS;
  }

  const parsedSeconds = Math.trunc(Number(header));

  if (Number.isFinite(parsedSeconds) && parsedSeconds > 0) {
    return parsedSeconds;
  }

  return DEFAULT_RETRY_AFTER_SECONDS;
};

const createSpotifyError = (response: Response, fallbackMessage: string) => {
  const retryAfterSeconds =
    response.status === HTTP_TOO_MANY_REQUESTS
      ? parseRetryAfterSeconds(response)
      : undefined;

  return new SpotifyApiError(
    fallbackMessage,
    response.status,
    retryAfterSeconds
  );
};

const spotifyFetch = async (
  path: string,
  accessToken: string,
  init: RequestInit = {}
) => {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);

  return await fetch(`${SPOTIFY_API_BASE}${path}`, {
    ...init,
    cache: "no-store",
    headers,
  });
};

const buildTrackUriQuery = (trackId: string) => {
  const trackUri = `spotify:track:${trackId}`;

  return `uris=${encodeURIComponent(trackUri)}`;
};

const pickAlbumImageUrl = (
  images: { url?: string | undefined }[] | undefined
) => {
  const firstImage = images?.find(
    (image) => image.url !== undefined && image.url !== ""
  );

  return firstImage?.url ?? null;
};

/**
 * Retrieves the user's Spotify access token from Better Auth's encrypted account cookie,
 * refreshing it when expired (and writing the updated cookie when called from a Route Handler).
 *
 * @param requestHeaders - Incoming request headers containing the Better Auth cookies.
 * @returns The Spotify access token, or null if unavailable.
 */
export const getSpotifyAccessToken = async (requestHeaders: Headers) => {
  try {
    const tokenResult = await auth.api.getAccessToken({
      body: { useAccountCookie: true },
      headers: requestHeaders,
    });

    if (tokenResult.accessToken === "") {
      return null;
    }

    return tokenResult.accessToken;
  } catch {
    return null;
  }
};

const isTrackFavorite = async (accessToken: string, trackId: string) => {
  const response = await spotifyFetch(
    `/me/library/contains?${buildTrackUriQuery(trackId)}`,
    accessToken
  );

  if (!response.ok) {
    throw createSpotifyError(
      response,
      "Could not check whether the song is in your favorites."
    );
  }

  const parsed = spotifyContainsSchema.safeParse(await response.json());

  if (!parsed.success) {
    throw new SpotifyApiError(
      "Unexpected response from Spotify favorites check.",
      HTTP_BAD_GATEWAY
    );
  }

  return parsed.data[0] ?? false;
};

/**
 * Fetches the user's currently playing item from Spotify and checks if it is in favorites.
 *
 * @param accessToken - Valid Spotify OAuth access token.
 * @returns Idle, non-track, or track playback state.
 */
export const getNowPlaying = async (accessToken: string) => {
  const response = await spotifyFetch(
    "/me/player/currently-playing",
    accessToken
  );

  if (response.status === HTTP_NO_CONTENT) {
    return { status: "idle" } satisfies NowPlayingResponse;
  }

  if (!response.ok) {
    throw createSpotifyError(
      response,
      "Could not load what is currently playing on Spotify."
    );
  }

  const parsed = spotifyCurrentlyPlayingSchema.safeParse(await response.json());

  if (!parsed.success) {
    throw new SpotifyApiError(
      "Unexpected response from Spotify playback.",
      HTTP_BAD_GATEWAY
    );
  }

  const payload = parsed.data;
  const playingType = payload.currently_playing_type ?? "unknown";
  const { item } = payload;

  if (playingType !== "track" || item === null || item === undefined) {
    return {
      kind: playingType,
      status: "non-track",
    } satisfies NowPlayingResponse;
  }

  if (item.type !== "track" || item.id === undefined || item.id === "") {
    return {
      kind: playingType,
      status: "non-track",
    } satisfies NowPlayingResponse;
  }

  const favorite = await isTrackFavorite(accessToken, item.id);

  const artists = (item.artists ?? [])
    .map((artist) => artist.name)
    .filter((name): name is string => name !== undefined && name !== "");

  return {
    status: "track",
    track: {
      artists,
      albumImageUrl: pickAlbumImageUrl(item.album?.images),
      albumName: item.album?.name ?? "",
      durationMs: item.duration_ms ?? 0,
      id: item.id,
      isFavorite: favorite,
      isPlaying: payload.is_playing === true,
      name: item.name ?? "Unknown track",
      progressMs: payload.progress_ms ?? 0,
    },
  } satisfies NowPlayingResponse;
};

/**
 * Adds a track to the user's Spotify favorites.
 *
 * @param accessToken - Valid Spotify OAuth access token.
 * @param trackId - Spotify track ID.
 */
export const addTrackToFavorites = async (
  accessToken: string,
  trackId: string
) => {
  const response = await spotifyFetch(
    `/me/library?${buildTrackUriQuery(trackId)}`,
    accessToken,
    { method: "PUT" }
  );

  if (!response.ok) {
    throw createSpotifyError(
      response,
      "Could not add the song to your favorites."
    );
  }
};

const getSkipFailureReason = (status: number) => {
  if (status === HTTP_FORBIDDEN) {
    return "skipping to the next song requires Spotify Premium.";
  }

  if (status === HTTP_NOT_FOUND) {
    return "no active Spotify device was found to skip.";
  }

  return "skipping to the next song did not work.";
};

const requestSkipToNext = async (accessToken: string) =>
  await spotifyFetch("/me/player/next", accessToken, { method: "POST" });

/**
 * Skips the user's Spotify playback to the next song.
 * Rate limits and expired sessions throw; other failures return a warning.
 *
 * @param accessToken - Valid Spotify OAuth access token.
 * @returns Whether the skip succeeded, with a warning when it did not.
 */
export const skipToNextTrack = async (accessToken: string) => {
  const response = await requestSkipToNext(accessToken);

  if (
    response.status === HTTP_TOO_MANY_REQUESTS ||
    response.status === HTTP_UNAUTHORIZED
  ) {
    throw createSpotifyError(response, "Could not skip to the next song.");
  }

  if (!response.ok) {
    const reason = getSkipFailureReason(response.status);

    return {
      skipWarning: `Could not skip: ${reason}`,
      skipped: false,
    } satisfies SkipResponse;
  }

  return { skipped: true } satisfies SkipResponse;
};

/**
 * Removes a track from the user's Spotify favorites and attempts to skip to the next song.
 * If skipping fails, the track stays removed and a warning note is returned.
 *
 * @param accessToken - Valid Spotify OAuth access token.
 * @param trackId - Spotify track ID.
 * @returns Favorite state and whether the skip succeeded.
 */
export const removeTrackFromFavoritesAndSkip = async (
  accessToken: string,
  trackId: string
) => {
  const removeResponse = await spotifyFetch(
    `/me/library?${buildTrackUriQuery(trackId)}`,
    accessToken,
    { method: "DELETE" }
  );

  if (!removeResponse.ok) {
    throw createSpotifyError(
      removeResponse,
      "Could not remove the song from your favorites."
    );
  }

  const skipResponse = await requestSkipToNext(accessToken);

  if (!skipResponse.ok) {
    const reason = getSkipFailureReason(skipResponse.status);

    return {
      isFavorite: false,
      skipWarning: `Removed from favorites, but ${reason}`,
      skipped: false,
    } satisfies FavoriteMutationResponse;
  }

  return {
    isFavorite: false,
    skipped: true,
  } satisfies FavoriteMutationResponse;
};
