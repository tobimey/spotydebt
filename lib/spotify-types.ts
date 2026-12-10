import { z } from "zod";

const TRACK_ID_PATTERN = /^[A-Za-z0-9]{1,64}$/u;

/**
 * Schema for validating a Spotify track ID sent from the client.
 */
export const favoriteMutationRequestSchema = z.object({
  trackId: z.string().regex(TRACK_ID_PATTERN),
});

/**
 * Schema for a currently playing Spotify track with its favorite status.
 */
export const nowPlayingTrackSchema = z.object({
  albumImageUrl: z.string().nullable(),
  albumName: z.string(),
  artists: z.array(z.string()),
  durationMs: z.number(),
  id: z.string(),
  isFavorite: z.boolean(),
  isPlaying: z.boolean(),
  name: z.string(),
  progressMs: z.number(),
});

/**
 * Schema for the `/api/spotify/now-playing` response payload.
 */
export const nowPlayingResponseSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("idle") }),
  z.object({ kind: z.string(), status: z.literal("non-track") }),
  z.object({ status: z.literal("track"), track: nowPlayingTrackSchema }),
]);

/**
 * Schema for the `/api/spotify/favorites` response payload.
 */
export const favoriteMutationResponseSchema = z.object({
  isFavorite: z.boolean(),
  skipWarning: z.string().optional(),
  skipped: z.boolean().optional(),
});

/**
 * Schema for the `/api/spotify/next` response payload.
 */
export const skipResponseSchema = z.object({
  skipWarning: z.string().optional(),
  skipped: z.boolean(),
});

/**
 * Currently playing Spotify track with its favorite status.
 */
export type NowPlayingTrack = z.infer<typeof nowPlayingTrackSchema>;

/**
 * Playback state returned by `/api/spotify/now-playing`.
 */
export type NowPlayingResponse = z.infer<typeof nowPlayingResponseSchema>;

/**
 * Result returned by `/api/spotify/favorites` mutations.
 */
export type FavoriteMutationResponse = z.infer<
  typeof favoriteMutationResponseSchema
>;

/**
 * Result returned by `/api/spotify/next`.
 */
export type SkipResponse = z.infer<typeof skipResponseSchema>;
