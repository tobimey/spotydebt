import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const NON_EMAIL_LOCAL_CHAR_PATTERN = /[^a-zA-Z0-9._-]/gu;

const buildFallbackEmail = (spotifyId: string) => {
  const localPart = spotifyId.replaceAll(NON_EMAIL_LOCAL_CHAR_PATTERN, "_");

  return `${localPart}@spotify.invalid`;
};

const SPOTIFY_SCOPES = [
  "user-read-currently-playing",
  "user-read-playback-state",
  "user-library-read",
  "user-library-modify",
  "user-modify-playback-state",
];

/**
 * Stateless Better Auth instance configured for Spotify OAuth with encrypted cookie sessions.
 */
export const auth = betterAuth({
  account: {
    storeAccountCookie: true,
    storeStateStrategy: "cookie",
  },
  baseURL: process.env["BETTER_AUTH_URL"],
  plugins: [nextCookies()],
  secret: process.env["BETTER_AUTH_SECRET"],
  session: {
    cookieCache: {
      enabled: true,
      maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
      refreshCache: true,
      strategy: "jwe",
    },
  },
  socialProviders: {
    spotify: {
      clientId: process.env["SPOTIFY_CLIENT_ID"] ?? "",
      clientSecret: process.env["SPOTIFY_CLIENT_SECRET"] ?? "",
      mapProfileToUser: (profile) => {
        const email: string | undefined = profile.email;
        const displayName: string | undefined = profile.display_name;

        return {
          email:
            email !== undefined && email !== ""
              ? email
              : buildFallbackEmail(profile.id),
          name:
            displayName !== undefined && displayName !== ""
              ? displayName
              : profile.id,
        };
      },
      scope: SPOTIFY_SCOPES,
    },
  },
});
