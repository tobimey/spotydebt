import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { SpotifyApiError, skipToNextTrack } from "@/lib/spotify";
import {
  NO_STORE_HEADERS,
  requireSpotifyAccessToken,
  spotifyApiErrorResponse,
  unexpectedSpotifyErrorResponse,
} from "@/lib/spotify-route";

/**
 * Skips the user's Spotify playback to the next song.
 *
 * @param request - Incoming POST request.
 * @returns JSON skip result or an error response.
 */
const handlePost = async (request: NextRequest) => {
  const authResult = await requireSpotifyAccessToken(
    request,
    "Sign in with Spotify to control playback."
  );

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const result = await skipToNextTrack(authResult.accessToken);

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (error) {
    if (error instanceof SpotifyApiError) {
      return spotifyApiErrorResponse(
        error,
        "Spotify rate limit reached. Try again shortly."
      );
    }

    return unexpectedSpotifyErrorResponse("Could not reach Spotify.");
  }
};

export { handlePost as POST };
