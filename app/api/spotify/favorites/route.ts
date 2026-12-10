import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  addTrackToFavorites,
  removeTrackFromFavoritesAndSkip,
  SpotifyApiError,
} from "@/lib/spotify";
import {
  NO_STORE_HEADERS,
  requireSpotifyAccessToken,
  spotifyApiErrorResponse,
  unexpectedSpotifyErrorResponse,
} from "@/lib/spotify-route";
import { favoriteMutationRequestSchema } from "@/lib/spotify-types";

const HTTP_BAD_REQUEST = 400;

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

/**
 * Adds the given Spotify track to the user's favorites.
 *
 * @param request - Incoming PUT request with `{ trackId }`.
 * @returns JSON confirmation or an error response.
 */
const handlePut = async (request: NextRequest) => {
  const authResult = await requireSpotifyAccessToken(
    request,
    "Sign in with Spotify to update favorites."
  );

  if ("response" in authResult) {
    return authResult.response;
  }

  const trackId = await parseTrackId(request);

  if (trackId === null) {
    return NextResponse.json(
      { error: "A valid Spotify track ID is required." },
      { headers: NO_STORE_HEADERS, status: HTTP_BAD_REQUEST }
    );
  }

  try {
    await addTrackToFavorites(authResult.accessToken, trackId);

    return NextResponse.json(
      { isFavorite: true },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    if (error instanceof SpotifyApiError) {
      return spotifyApiErrorResponse(
        error,
        "Spotify rate limit reached. Try again shortly."
      );
    }

    return unexpectedSpotifyErrorResponse(
      "Could not update Spotify favorites."
    );
  }
};

/**
 * Removes the given Spotify track from the user's favorites and skips to the next song.
 *
 * @param request - Incoming DELETE request with `{ trackId }`.
 * @returns JSON result including any skip warning, or an error response.
 */
const handleDelete = async (request: NextRequest) => {
  const authResult = await requireSpotifyAccessToken(
    request,
    "Sign in with Spotify to update favorites."
  );

  if ("response" in authResult) {
    return authResult.response;
  }

  const trackId = await parseTrackId(request);

  if (trackId === null) {
    return NextResponse.json(
      { error: "A valid Spotify track ID is required." },
      { headers: NO_STORE_HEADERS, status: HTTP_BAD_REQUEST }
    );
  }

  try {
    const result = await removeTrackFromFavoritesAndSkip(
      authResult.accessToken,
      trackId
    );

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (error) {
    if (error instanceof SpotifyApiError) {
      return spotifyApiErrorResponse(
        error,
        "Spotify rate limit reached. Try again shortly."
      );
    }

    return unexpectedSpotifyErrorResponse(
      "Could not update Spotify favorites."
    );
  }
};

export { handleDelete as DELETE, handlePut as PUT };
