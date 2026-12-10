import { startFavoritesPlayback } from "@/lib/spotify";
import { jsonNoStore, withSpotifyToken } from "@/lib/spotify-route";

/**
 * Starts shuffled playback of the user's favorites on a Spotify device.
 */
const handlePost = withSpotifyToken(
  async (_request, accessToken) =>
    jsonNoStore(await startFavoritesPlayback(accessToken)),
  {
    failureMessage: "Could not reach Spotify.",
    signedOutMessage: "Sign in with Spotify to control playback.",
  }
);

export { handlePost as POST };
