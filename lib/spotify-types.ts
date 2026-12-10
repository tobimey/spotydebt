import { z } from "zod";

const TRACK_ID_PATTERN = /^[A-Za-z0-9]{1,64}$/u;

/**
 * Schema for a Spotify track ID sent from the client.
 */
export const trackIdSchema = z.string().regex(TRACK_ID_PATTERN);

const MAX_FAVORITE_TRACK_IDS = 40;

/**
 * Schema for validating the body of a favorites mutation. `favoriteTrackIds` carries
 * the saved releases of the playing song's recording (same ISRC), so removals delete
 * the copy that is actually in the user's favorites.
 */
export const favoriteMutationRequestSchema = z.object({
  favoriteTrackIds: z
    .array(trackIdSchema)
    .max(MAX_FAVORITE_TRACK_IDS)
    .optional(),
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
  favoriteTrackIds: z.array(trackIdSchema),
  id: z.string(),
  isFavorite: z.boolean(),
  isPlaying: z.boolean(),
  isrc: z.string().nullable(),
  name: z.string(),
  progressMs: z.number(),
});

/**
 * Schema for the `/api/spotify/now-playing` response payload.
 * `isFavorite` and `favoriteTrackIds` are null when the track is the one the client
 * said it already knows.
 */
export const nowPlayingResponseSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("idle") }),
  z.object({ kind: z.string(), status: z.literal("non-track") }),
  z.object({
    status: z.literal("track"),
    track: nowPlayingTrackSchema.extend({
      favoriteTrackIds: z.array(trackIdSchema).nullable(),
      isFavorite: z.boolean().nullable(),
    }),
  }),
]);

/**
 * Query parameter on `/api/spotify/favorites-index` naming the first favorite to return.
 */
export const FAVORITES_INDEX_OFFSET_PARAM = "offset";

/**
 * Schema for one favorite in the favorites index: a saved track ID and its ISRC.
 */
export const favoritesIndexEntrySchema = z.object({
  id: trackIdSchema,
  isrc: z.string(),
});

/**
 * Schema for the `/api/spotify/favorites-index` response payload: one page of the
 * user's favorites, newest first. `ownerId` identifies the signed-in user so a stored
 * index from another account is never reused.
 */
export const favoritesIndexPageSchema = z.object({
  items: z.array(favoritesIndexEntrySchema),
  nextOffset: z.number().int().nonnegative().nullable(),
  ownerId: z.string(),
});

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
 * A saved track ID and its ISRC.
 */
export type FavoritesIndexEntry = z.infer<typeof favoritesIndexEntrySchema>;

/**
 * One page of the user's favorites returned by `/api/spotify/favorites-index`.
 */
export type FavoritesIndexPage = z.infer<typeof favoritesIndexPageSchema>;

/**
 * Result returned by `/api/spotify/next`.
 */
export type SkipResponse = z.infer<typeof skipResponseSchema>;

/**
 * Result returned by `/api/spotify/play-favorites`.
 */
export type StartPlaybackResponse = z.infer<typeof startPlaybackResponseSchema>;
