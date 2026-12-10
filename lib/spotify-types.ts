import { z } from "zod";

const TRACK_ID_PATTERN = /^[A-Za-z0-9]{1,64}$/u;

/**
 * Schema for a Spotify track ID sent from the client.
 */
export const trackIdSchema = z.string().regex(TRACK_ID_PATTERN);

/**
 * Schema for validating the `{ trackId }` body of a favorites mutation.
 */
export const favoriteMutationRequestSchema = z.object({
  trackId: trackIdSchema,
});

/**
 * Query parameter on `/api/spotify/now-playing` naming the track whose favorite
 * status the client already knows, so the server can skip checking it again.
 */
export const KNOWN_TRACK_ID_PARAM = "knownTrackId";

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
 * `isFavorite` is null when the track is the one the client said it already knows.
 */
export const nowPlayingResponseSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("idle") }),
  z.object({ kind: z.string(), status: z.literal("non-track") }),
  z.object({
    status: z.literal("track"),
    track: nowPlayingTrackSchema.extend({ isFavorite: z.boolean().nullable() }),
  }),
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
 * Schema for the `/api/spotify/play-favorites` response payload.
 */
export const startPlaybackResponseSchema = z.object({
  started: z.boolean(),
  warning: z.string().optional(),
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
 * Playback state shown in the UI, with the favorite status always resolved.
 */
export type NowPlayingState =
  | Exclude<NowPlayingResponse, { status: "track" }>
  | { status: "track"; track: NowPlayingTrack };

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

/**
 * Result returned by `/api/spotify/play-favorites`.
 */
export type StartPlaybackResponse = z.infer<typeof startPlaybackResponseSchema>;
