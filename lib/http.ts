/**
 * HTTP status codes used by the Spotify routes and the client that calls them.
 */
export const HTTP_STATUS = {
  BAD_GATEWAY: 502,
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  GATEWAY_TIMEOUT: 504,
  NO_CONTENT: 204,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  UNAUTHORIZED: 401,
} as const;

/**
 * Shown whenever the user's Spotify session can no longer be used.
 */
export const SESSION_EXPIRED_MESSAGE =
  "Your Spotify session expired. Please sign in again.";

const DEFAULT_RETRY_AFTER_SECONDS = 5;

/**
 * Reads a response's `Retry-After` header as whole seconds, falling back to a short default.
 *
 * @param response - Response that may carry a `Retry-After` header.
 * @returns The number of seconds to wait before retrying.
 */
export const parseRetryAfterSeconds = (response: Response) => {
  const header = response.headers.get("retry-after");

  if (header === null || header === "") {
    return DEFAULT_RETRY_AFTER_SECONDS;
  }

  const seconds = Math.trunc(Number(header));

  if (Number.isFinite(seconds) && seconds > 0) {
    return seconds;
  }

  return DEFAULT_RETRY_AFTER_SECONDS;
};
