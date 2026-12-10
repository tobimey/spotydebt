import "server-only";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getLiveSessionUser } from "@/lib/session";
import type { SpotifyApiError } from "@/lib/spotify";
import { getSpotifyAccessToken } from "@/lib/spotify";

const HTTP_UNAUTHORIZED = 401;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_BAD_GATEWAY = 502;

/**
 * Cache-Control headers for dynamic Spotify API route responses.
 */
export const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

/**
 * Verifies the live Better Auth session and resolves the Spotify access token.
 *
 * @param request - Incoming Next.js request.
 * @param signedOutMessage - Error message when no session is present.
 * @returns Either `{ accessToken }` or an unauthorized `{ response }`.
 */
export const requireSpotifyAccessToken = async (
  request: NextRequest,
  signedOutMessage: string
) => {
  const user = await getLiveSessionUser(request.headers);

  if (!user) {
    return {
      response: NextResponse.json(
        { error: signedOutMessage },
        { headers: NO_STORE_HEADERS, status: HTTP_UNAUTHORIZED }
      ),
    };
  }

  const accessToken = await getSpotifyAccessToken(request.headers);

  if (accessToken === null) {
    return {
      response: NextResponse.json(
        { error: "Your Spotify session expired. Please sign in again." },
        { headers: NO_STORE_HEADERS, status: HTTP_UNAUTHORIZED }
      ),
    };
  }

  return { accessToken };
};

/**
 * Converts a typed `SpotifyApiError` into a Next.js JSON response with appropriate status and headers.
 *
 * @param error - The Spotify API error thrown by the Spotify client.
 * @param rateLimitMessage - Message shown to the client on 429 responses.
 * @returns A JSON `NextResponse`.
 */
export const spotifyApiErrorResponse = (
  error: SpotifyApiError,
  rateLimitMessage: string
) => {
  if (error.status === HTTP_TOO_MANY_REQUESTS) {
    const headers = new Headers(NO_STORE_HEADERS);

    if (error.retryAfterSeconds !== undefined) {
      headers.set("Retry-After", String(error.retryAfterSeconds));
    }

    return NextResponse.json(
      {
        error: rateLimitMessage,
        retryAfterSeconds: error.retryAfterSeconds,
      },
      { headers, status: HTTP_TOO_MANY_REQUESTS }
    );
  }

  if (error.status === HTTP_UNAUTHORIZED) {
    return NextResponse.json(
      { error: "Your Spotify session expired. Please sign in again." },
      { headers: NO_STORE_HEADERS, status: HTTP_UNAUTHORIZED }
    );
  }

  return NextResponse.json(
    { error: error.message },
    { headers: NO_STORE_HEADERS, status: HTTP_BAD_GATEWAY }
  );
};

/**
 * Builds a generic 502 response when an unexpected error prevents contacting Spotify.
 *
 * @param message - Safe fallback error message.
 * @returns A 502 JSON `NextResponse`.
 */
export const unexpectedSpotifyErrorResponse = (message: string) =>
  NextResponse.json(
    { error: message },
    { headers: NO_STORE_HEADERS, status: HTTP_BAD_GATEWAY }
  );
