import { skipToNextTrack } from "@/lib/spotify";
import { jsonNoStore, withSpotifyToken } from "@/lib/spotify-route";

/**
 * Skips the user's Spotify playback to the next song.
 */
const handlePost = withSpotifyToken(
  async (_request, accessToken) =>
    jsonNoStore(await skipToNextTrack(accessToken)),
  {
    failureMessage: "Could not reach Spotify.",
    signedOutMessage: "Sign in with Spotify to control playback.",
  }
);

export { handlePost as POST };
