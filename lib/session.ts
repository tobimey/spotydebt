import "server-only";
import { cacheLife } from "next/cache";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";

/**
 * Narrow user identity derived from the encrypted Better Auth session cookie.
 */
export interface SessionUser {
  email: string;
  id: string;
  image: string | null;
  name: string;
}

const SESSION_STALE_SECONDS = 60;

const readSessionUser = async (requestHeaders: Headers) => {
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session) {
    return null;
  }

  return {
    email: session.user.email,
    id: session.user.id,
    image: session.user.image ?? null,
    name: session.user.name,
  } satisfies SessionUser;
};

/**
 * Reads the current user from the encrypted Better Auth session cookie using a private cache.
 *
 * @returns The narrow user object, or null when signed out.
 */
export const getSessionUser = async () => {
  "use cache: private";
  cacheLife({ stale: SESSION_STALE_SECONDS });

  return await readSessionUser(await headers());
};

/**
 * Verifies the live session cookie for Route Handlers and Server Actions without caching.
 *
 * @param requestHeaders - Incoming request headers containing the session cookie.
 * @returns The narrow user object, or null when signed out.
 */
export const getLiveSessionUser = async (requestHeaders: Headers) =>
  await readSessionUser(requestHeaders);
