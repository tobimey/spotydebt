import { getNowPlaying } from "@/lib/spotify";
import { jsonNoStore, withSpotifyToken } from "@/lib/spotify-route";
import { KNOWN_TRACK_ID_PARAM, trackIdSchema } from "@/lib/spotify-types";

/**
 * Returns the user's currently playing Spotify track and its favorite status.
 * With `?knownTrackId=<id>`, the favorites check is skipped when that track is still
 * playing (`isFavorite: null`), so a regular poll costs one Spotify call instead of two.
 */
const handleGet = withSpotifyToken(
  async (request, accessToken) => {
    const knownTrackId = trackIdSchema.safeParse(
      request.nextUrl.searchParams.get(KNOWN_TRACK_ID_PARAM)
    );

    return jsonNoStore(
      await getNowPlaying(
        accessToken,
        knownTrackId.success ? knownTrackId.data : null
      )
    );
  },
  {
    failureMessage: "Could not reach Spotify.",
    rateLimitMessage: "Spotify rate limit reached. Waiting before refreshing.",
    signedOutMessage: "Sign in with Spotify to view what is playing.",
  }
);

export { handleGet as GET };
