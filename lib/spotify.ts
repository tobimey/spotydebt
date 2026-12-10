import "server-only";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { HTTP_STATUS, parseRetryAfterSeconds } from "@/lib/http";
import type {
  FavoriteMutationResponse,
  FavoritesIndexEntry,
  NowPlayingResponse,
  SkipResponse,
  StartPlaybackResponse,
} from "@/lib/spotify-types";

const SPOTIFY_API_BASE = "https://api.spotify.com/v1";
const SPOTIFY_TIMEOUT_MS = 8000;
const FAVORITES_PAGE_SIZE = 50;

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
  external_ids: z.object({ isrc: z.string().optional() }).optional(),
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

const spotifySavedTracksPageSchema = z.object({
  items: z.array(
    z.object({
      track: z
        .object({
          external_ids: z.object({ isrc: z.string().optional() }).optional(),
          id: z.string().nullable().optional(),
        })
        .nullable()
        .optional(),
    })
  ),
  next: z.string().nullable().optional(),
});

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

const createSpotifyError = (response: Response, fallbackMessage: string) => {
  const retryAfterSeconds =
    response.status === HTTP_STATUS.TOO_MANY_REQUESTS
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

  try {
    return await fetch(`${SPOTIFY_API_BASE}${path}`, {
      ...init,
      cache: "no-store",
      headers,
      signal: AbortSignal.timeout(SPOTIFY_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new SpotifyApiError(
        "Spotify did not respond in time.",
        HTTP_STATUS.GATEWAY_TIMEOUT
      );
    }

    throw error;
  }
};

const buildTrackUriQuery = (trackIds: string[]) => {
  const trackUris = trackIds.map((trackId) =>
    encodeURIComponent(`spotify:track:${trackId}`)
  );

  return `uris=${trackUris.join(",")}`;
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

const normalizeIsrc = (isrc: string | undefined) =>
  isrc === undefined || isrc === "" ? null : isrc.toUpperCase();

const isTrackFavorite = async (accessToken: string, trackId: string) => {
  const response = await spotifyFetch(
    `/me/library/contains?${buildTrackUriQuery([trackId])}`,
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
      HTTP_STATUS.BAD_GATEWAY
    );
  }

  return parsed.data[0] ?? false;
};

const toFavoriteTrackIds = (trackId: string, isFavorite: boolean | null) => {
  if (isFavorite === null) {
    return null;
  }

  return isFavorite ? [trackId] : [];
};

/**
 * Fetches the user's currently playing item from Spotify and checks if it is in favorites.
 * The favorites check is skipped (`isFavorite: null`) when the item is `knownTrackId`.
 *
 * @param accessToken - Valid Spotify OAuth access token.
 * @param knownTrackId - Track whose favorite status the caller already knows, if any.
 * @returns Idle, non-track, or track playback state.
 */
export const getNowPlaying = async (
  accessToken: string,
  knownTrackId: string | null
) => {
  const response = await spotifyFetch(
    "/me/player/currently-playing",
    accessToken
  );

  if (response.status === HTTP_STATUS.NO_CONTENT) {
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
      HTTP_STATUS.BAD_GATEWAY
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

  const favorite =
    item.id === knownTrackId
      ? null
      : await isTrackFavorite(accessToken, item.id);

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
      favoriteTrackIds: toFavoriteTrackIds(item.id, favorite),
      isFavorite: favorite,
      isrc: normalizeIsrc(item.external_ids?.isrc),
      isPlaying: payload.is_playing === true,
      name: item.name ?? "Unknown track",
      progressMs: payload.progress_ms ?? 0,
    },
  } satisfies NowPlayingResponse;
};

/**
 * Fetches one page of the user's favorites, newest first, as track ID and ISRC pairs.
 * Favorites without an ISRC (such as local files) are left out.
 *
 * @param accessToken - Valid Spotify OAuth access token.
 * @param offset - Index of the first favorite to return.
 * @returns The page's favorites and the offset of the next page, or null on the last page.
 */
export const getFavoritesIndexPage = async (
  accessToken: string,
  offset: number
) => {
  const query = new URLSearchParams({
    limit: String(FAVORITES_PAGE_SIZE),
    offset: String(offset),
  });

  const response = await spotifyFetch(
    `/me/tracks?${query.toString()}`,
    accessToken
  );

  if (!response.ok) {
    throw createSpotifyError(response, "Could not load your favorites.");
  }

  const parsed = spotifySavedTracksPageSchema.safeParse(await response.json());

  if (!parsed.success) {
    throw new SpotifyApiError(
      "Unexpected response from Spotify favorites.",
      HTTP_STATUS.BAD_GATEWAY
    );
  }

  const items: FavoritesIndexEntry[] = [];

  for (const { track } of parsed.data.items) {
    const id = track?.id;
    const isrc = normalizeIsrc(track?.external_ids?.isrc);

    if (id !== null && id !== undefined && id !== "" && isrc !== null) {
      items.push({ id, isrc });
    }
  }

  const hasNextPage =
    parsed.data.next !== null && parsed.data.next !== undefined;

  return {
    items,
    nextOffset: hasNextPage ? offset + parsed.data.items.length : null,
  };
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
    `/me/library?${buildTrackUriQuery([trackId])}`,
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
  if (status === HTTP_STATUS.FORBIDDEN) {
    return "skipping to the next song requires Spotify Premium.";
  }

  if (status === HTTP_STATUS.NOT_FOUND) {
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
    response.status === HTTP_STATUS.TOO_MANY_REQUESTS ||
    response.status === HTTP_STATUS.UNAUTHORIZED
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
 * Removes tracks from the user's Spotify favorites and attempts to skip to the next song.
 * If skipping fails, the tracks stay removed and a warning note is returned.
 *
 * @param accessToken - Valid Spotify OAuth access token.
 * @param trackIds - Spotify track IDs: the playing track and any saved release of the same recording.
 * @returns Favorite state and whether the skip succeeded.
 */
export const removeTrackFromFavoritesAndSkip = async (
  accessToken: string,
  trackIds: string[]
) => {
  const removeResponse = await spotifyFetch(
    `/me/library?${buildTrackUriQuery(trackIds)}`,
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

const spotifyDeviceSchema = z.object({
  id: z.string().nullable().optional(),
  is_active: z.boolean().optional(),
  is_restricted: z.boolean().optional(),
});

const spotifyDevicesSchema = z.object({
  devices: z.array(spotifyDeviceSchema),
});

const spotifyUserSchema = z.object({
  id: z.string().min(1),
});

const NO_DEVICE_WARNING =
  "No Spotify device found. Open Spotify on your phone or computer, then try again.";

const pickPlaybackDeviceId = async (accessToken: string) => {
  const response = await spotifyFetch("/me/player/devices", accessToken);

  if (!response.ok) {
    throw createSpotifyError(response, "Could not load your Spotify devices.");
  }

  const parsed = spotifyDevicesSchema.safeParse(await response.json());

  if (!parsed.success) {
    throw new SpotifyApiError(
      "Unexpected response from Spotify devices.",
      HTTP_STATUS.BAD_GATEWAY
    );
  }

  const usable = parsed.data.devices.filter(
    (device) =>
      device.is_restricted !== true &&
      device.id !== null &&
      device.id !== undefined &&
      device.id !== ""
  );

  const device = usable.find((item) => item.is_active === true) ?? usable[0];

  return device?.id ?? null;
};

const getSpotifyUserId = async (accessToken: string) => {
  const response = await spotifyFetch("/me", accessToken);

  if (!response.ok) {
    throw createSpotifyError(response, "Could not load your Spotify profile.");
  }

  const parsed = spotifyUserSchema.safeParse(await response.json());

  if (!parsed.success) {
    throw new SpotifyApiError(
      "Unexpected response from Spotify profile.",
      HTTP_STATUS.BAD_GATEWAY
    );
  }

  return parsed.data.id;
};

const getPlaybackFailureReason = (status: number) => {
  if (status === HTTP_STATUS.FORBIDDEN) {
    return "Starting playback requires Spotify Premium.";
  }

  if (status === HTTP_STATUS.NOT_FOUND) {
    return NO_DEVICE_WARNING;
  }

  return "Could not start playing your favorites.";
};

/**
 * Starts shuffled playback of the user's favorites on their active (or first available) device.
 * Rate limits and expired sessions throw; other failures return a warning.
 *
 * @param accessToken - Valid Spotify OAuth access token.
 * @returns Whether playback started, with a warning when it did not.
 */
export const startFavoritesPlayback = async (accessToken: string) => {
  const deviceId = await pickPlaybackDeviceId(accessToken);

  if (deviceId === null) {
    return {
      started: false,
      warning: NO_DEVICE_WARNING,
    } satisfies StartPlaybackResponse;
  }

  const userId = await getSpotifyUserId(accessToken);
  const deviceQuery = `device_id=${encodeURIComponent(deviceId)}`;

  const playResponse = await spotifyFetch(
    `/me/player/play?${deviceQuery}`,
    accessToken,
    {
      body: JSON.stringify({
        context_uri: `spotify:user:${userId}:collection`,
      }),
      headers: { "Content-Type": "application/json" },
      method: "PUT",
    }
  );

  if (
    playResponse.status === HTTP_STATUS.TOO_MANY_REQUESTS ||
    playResponse.status === HTTP_STATUS.UNAUTHORIZED
  ) {
    throw createSpotifyError(
      playResponse,
      "Could not start playing your favorites."
    );
  }

  if (!playResponse.ok) {
    return {
      started: false,
      warning: getPlaybackFailureReason(playResponse.status),
    } satisfies StartPlaybackResponse;
  }

  // Shuffle is best effort: playback already started, so a failure here is not worth surfacing.
  await spotifyFetch(
    `/me/player/shuffle?state=true&${deviceQuery}`,
    accessToken,
    { method: "PUT" }
  );

  return { started: true } satisfies StartPlaybackResponse;
};
