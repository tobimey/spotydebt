import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getNowPlaying, SpotifyApiError } from "@/lib/spotify";
import {
  NO_STORE_HEADERS,
  requireSpotifyAccessToken,
  spotifyApiErrorResponse,
  unexpectedSpotifyErrorResponse,
} from "@/lib/spotify-route";

/**
 * Returns the authenticated user's currently playing Spotify track and favorite status.
 *
 * @param request - Incoming GET request.
 * @returns JSON playback state or an error response.
 */
const handleGet = async (request: NextRequest) => {
  const authResult = await requireSpotifyAccessToken(
    request,
    "Sign in with Spotify to view what is playing."
  );

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const data = await getNowPlaying(authResult.accessToken);

    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  } catch (error) {
    if (error instanceof SpotifyApiError) {
      return spotifyApiErrorResponse(
        error,
        "Spotify rate limit reached. Waiting before refreshing."
      );
    }

    return unexpectedSpotifyErrorResponse("Could not reach Spotify.");
  }
};

export { handleGet as GET };
