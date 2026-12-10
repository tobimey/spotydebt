import { z } from "zod";

import { HTTP_STATUS, SESSION_EXPIRED_MESSAGE } from "@/lib/http";
import { getLiveSessionUser } from "@/lib/session";
import { getFavoritesIndexPage } from "@/lib/spotify";
import { jsonNoStore, withSpotifyToken } from "@/lib/spotify-route";
import type { FavoritesIndexPage } from "@/lib/spotify-types";
import { FAVORITES_INDEX_OFFSET_PARAM } from "@/lib/spotify-types";

const MAX_FAVORITES_OFFSET = 1_000_000;

const offsetSchema = z.coerce.number().int().min(0).max(MAX_FAVORITES_OFFSET);

/**
 * Returns one page of the user's favorites (track ID and ISRC pairs, newest first),
 * starting at `?offset=<n>`. The client pages through them to match songs saved
 * from a different release of the same recording.
 */
const handleGet = withSpotifyToken(
  async (request, accessToken) => {
    const offset = offsetSchema.safeParse(
      request.nextUrl.searchParams.get(FAVORITES_INDEX_OFFSET_PARAM) ?? "0"
    );

    if (!offset.success) {
      return jsonNoStore(
        { error: "A valid offset is required." },
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const user = await getLiveSessionUser(request.headers);

    if (!user) {
      return jsonNoStore(
        { error: SESSION_EXPIRED_MESSAGE },
        HTTP_STATUS.UNAUTHORIZED
      );
    }

    const page = await getFavoritesIndexPage(accessToken, offset.data);

    return jsonNoStore({
      ...page,
      ownerId: user.id,
    } satisfies FavoritesIndexPage);
  },
  {
    failureMessage: "Could not load your favorites.",
    rateLimitMessage: "Spotify rate limit reached. Waiting before continuing.",
    signedOutMessage: "Sign in with Spotify to load your favorites.",
  }
);

export { handleGet as GET };
