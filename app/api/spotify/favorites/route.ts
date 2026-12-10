import type { NextRequest } from "next/server";

import { HTTP_STATUS } from "@/lib/http";
import {
  addTrackToFavorites,
  removeTrackFromFavoritesAndSkip,
} from "@/lib/spotify";
import { jsonNoStore, withSpotifyToken } from "@/lib/spotify-route";
import { favoriteMutationRequestSchema } from "@/lib/spotify-types";

const ROUTE_OPTIONS = {
  failureMessage: "Could not update Spotify favorites.",
  signedOutMessage: "Sign in with Spotify to update favorites.",
};

const parseTrackId = async (request: NextRequest) => {
  try {
    const parsed = favoriteMutationRequestSchema.safeParse(
      await request.json()
    );

    return parsed.success ? parsed.data.trackId : null;
  } catch {
    return null;
  }
};

const invalidTrackIdResponse = () =>
  jsonNoStore(
    { error: "A valid Spotify track ID is required." },
    HTTP_STATUS.BAD_REQUEST
  );

/**
 * Adds the track in the `{ trackId }` body to the user's favorites.
 */
const handlePut = withSpotifyToken(async (request, accessToken) => {
  const trackId = await parseTrackId(request);

  if (trackId === null) {
    return invalidTrackIdResponse();
  }

  await addTrackToFavorites(accessToken, trackId);

  return jsonNoStore({ isFavorite: true });
}, ROUTE_OPTIONS);

/**
 * Removes the track in the `{ trackId }` body from the user's favorites and skips to the next song.
 */
const handleDelete = withSpotifyToken(async (request, accessToken) => {
  const trackId = await parseTrackId(request);

  if (trackId === null) {
    return invalidTrackIdResponse();
  }

  return jsonNoStore(
    await removeTrackFromFavoritesAndSkip(accessToken, trackId)
  );
}, ROUTE_OPTIONS);

export { handleDelete as DELETE, handlePut as PUT };
