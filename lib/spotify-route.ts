import "server-only";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { HTTP_STATUS, SESSION_EXPIRED_MESSAGE } from "@/lib/http";
import { getLiveSessionUser } from "@/lib/session";
import { getSpotifyAccessToken, SpotifyApiError } from "@/lib/spotify";

const DEFAULT_RATE_LIMIT_MESSAGE =
  "Spotify rate limit reached. Try again shortly.";

/**
 * Cache-Control headers for dynamic Spotify API route responses.
 */
export const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

/**
 * Builds an uncached JSON response.
 *
 * @param body - JSON-serializable response body.
 * @param status - HTTP status, 200 by default.
 * @returns A JSON `NextResponse` with `Cache-Control: no-store`.
 */
export const jsonNoStore = <Body extends object>(body: Body, status?: number) =>
  NextResponse.json(body, { headers: NO_STORE_HEADERS, status });

const spotifyApiErrorResponse = (
  error: SpotifyApiError,
  rateLimitMessage: string
) => {
  if (error.status === HTTP_STATUS.TOO_MANY_REQUESTS) {
    const headers = new Headers(NO_STORE_HEADERS);

    if (error.retryAfterSeconds !== undefined) {
      headers.set("Retry-After", String(error.retryAfterSeconds));
    }

    return NextResponse.json(
      {
        error: rateLimitMessage,
        retryAfterSeconds: error.retryAfterSeconds,
      },
      { headers, status: HTTP_STATUS.TOO_MANY_REQUESTS }
    );
  }

  if (error.status === HTTP_STATUS.UNAUTHORIZED) {
    return jsonNoStore(
      { error: SESSION_EXPIRED_MESSAGE },
      HTTP_STATUS.UNAUTHORIZED
    );
  }

  return jsonNoStore({ error: error.message }, HTTP_STATUS.BAD_GATEWAY);
};

const resolveAccessToken = async (
  request: NextRequest,
  signedOutMessage: string
) => {
  const user = await getLiveSessionUser(request.headers);

  if (!user) {
    return {
      response: jsonNoStore(
        { error: signedOutMessage },
        HTTP_STATUS.UNAUTHORIZED
      ),
    };
  }

  const accessToken = await getSpotifyAccessToken(request.headers);

  if (accessToken === null) {
    return {
      response: jsonNoStore(
        { error: SESSION_EXPIRED_MESSAGE },
        HTTP_STATUS.UNAUTHORIZED
      ),
    };
  }

  return { accessToken };
};

interface SpotifyRouteOptions {
  /** Message returned when something other than Spotify fails. */
  failureMessage: string;
  /** Message returned on a Spotify 429. */
  rateLimitMessage?: string;
  /** Message returned when the visitor is not signed in. */
  signedOutMessage: string;
}

type SpotifyRouteHandler = (
  request: NextRequest,
  accessToken: string
) => Promise<Response>;

/**
 * Wraps a Route Handler so it runs only with a valid Spotify access token, and turns
 * thrown errors into JSON responses (401 for an expired session, 429 with `Retry-After`,
 * 502 or 504 for other Spotify failures).
 *
 * @param handler - Route logic that receives the request and the Spotify access token.
 * @param options - User-facing messages for the signed-out, rate-limited, and failure cases.
 * @returns A Route Handler.
 */
export const withSpotifyToken =
  (handler: SpotifyRouteHandler, options: SpotifyRouteOptions) =>
  async (request: NextRequest) => {
    const authResult = await resolveAccessToken(
      request,
      options.signedOutMessage
    );

    if ("response" in authResult) {
      return authResult.response;
    }

    try {
      return await handler(request, authResult.accessToken);
    } catch (error) {
      if (error instanceof SpotifyApiError) {
        return spotifyApiErrorResponse(
          error,
          options.rateLimitMessage ?? DEFAULT_RATE_LIMIT_MESSAGE
        );
      }

      return jsonNoStore(
        { error: options.failureMessage },
        HTTP_STATUS.BAD_GATEWAY
      );
    }
  };
