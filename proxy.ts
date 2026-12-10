import { getCookieCache } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Performs a cheap cookie-cache check to route signed-out visitors to the sign-in page
 * and signed-in visitors away from it. Authoritative checks remain on the server.
 *
 * @param request - The incoming Next.js request.
 * @returns A redirect response or NextResponse.next().
 */
export const proxy = async (request: NextRequest) => {
  const session = await getCookieCache(request, {
    secret: process.env["BETTER_AUTH_SECRET"],
    strategy: "jwe",
  });

  const { pathname } = request.nextUrl;

  if (!session && pathname === "/") {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  if (session && pathname === "/sign-in") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
};

export const config = {
  matcher: ["/", "/sign-in"],
};
