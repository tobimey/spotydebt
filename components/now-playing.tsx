"use client";

import { LogOut, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  EmptyStateCard,
  NowPlayingSkeleton,
  SHORTCUT_KEYS,
  TrackCard,
} from "@/components/now-playing-views";
import { Button } from "@/components/ui/button";
import { clearStoredFavoritesIndex } from "@/components/use-favorites-index";
import type { KeyboardShortcutMap } from "@/components/use-keyboard-shortcuts";
import { useKeyboardShortcuts } from "@/components/use-keyboard-shortcuts";
import type { NowPlayingViewState } from "@/components/use-now-playing";
import { useNowPlaying } from "@/components/use-now-playing";
import { authClient } from "@/lib/auth-client";

const getNonTrackCopy = (kind: string) => {
  if (kind === "episode") {
    return {
      description: "Favorites only apply to songs.",
      heading: "Podcast playing",
    };
  }

  if (kind === "ad") {
    return {
      description: "Waiting for the next song to start.",
      heading: "Ad playing",
    };
  }

  return {
    description: "Favorites only apply to songs.",
    heading: "Non-track playback",
  };
};

interface ShortcutActions {
  playFavorites: () => void;
  skip: () => void;
  toggleFavorite: () => void;
}

const getShortcuts = (
  view: NowPlayingViewState,
  isMutating: boolean,
  actions: ShortcutActions
) => {
  if (view.kind !== "ready" || isMutating) {
    return {} satisfies KeyboardShortcutMap;
  }

  const { data } = view;

  if (data.status === "idle") {
    return {
      [SHORTCUT_KEYS.playFavorites]: actions.playFavorites,
    } satisfies KeyboardShortcutMap;
  }

  if (data.status !== "track") {
    return {} satisfies KeyboardShortcutMap;
  }

  if (data.track.isFavorite) {
    return {
      [SHORTCUT_KEYS.keep]: actions.skip,
      [SHORTCUT_KEYS.remove]: actions.toggleFavorite,
    } satisfies KeyboardShortcutMap;
  }

  return {
    [SHORTCUT_KEYS.add]: actions.toggleFavorite,
    [SHORTCUT_KEYS.skip]: actions.skip,
  } satisfies KeyboardShortcutMap;
};

const trySignOut = async () => {
  try {
    const result = await authClient.signOut();

    return result.error === null;
  } catch {
    return false;
  }
};

interface NowPlayingProps {
  userName: string;
}

/**
 * Client-side now-playing interface with smart refresh, favorites toggle, and sign-out control.
 *
 * @param props - Authenticated user display name.
 * @returns The now-playing interface and sign-out control.
 */
export const NowPlaying = ({ userName }: NowPlayingProps) => {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const {
    clearScheduledRefresh,
    isMutating,
    note,
    playFavorites,
    refresh,
    skipToNext,
    toggleFavorite,
    view,
  } = useNowPlaying();

  useKeyboardShortcuts(
    getShortcuts(view, isMutating, {
      playFavorites: () => {
        void playFavorites();
      },
      skip: () => {
        void skipToNext();
      },
      toggleFavorite: () => {
        if (view.kind === "ready" && view.data.status === "track") {
          void toggleFavorite(view.data.track);
        }
      },
    })
  );

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError(null);
    clearScheduledRefresh();

    if (!(await trySignOut())) {
      setIsSigningOut(false);
      setSignOutError("Could not sign out. Please try again.");
      void refresh();

      return;
    }

    clearStoredFavoritesIndex();
    router.push("/sign-in");
    router.refresh();
  };

  const renderContent = () => {
    if (view.kind === "loading") {
      return <NowPlayingSkeleton />;
    }

    if (view.kind === "unauthorized") {
      return (
        <div className="border-border bg-card flex flex-col items-start gap-4 border p-6">
          <p className="text-sm leading-relaxed">{view.message}</p>
          <Button
            onClick={() => {
              router.push("/sign-in");
            }}
            size="sm"
            type="button"
          >
            Sign in with Spotify
          </Button>
        </div>
      );
    }

    if (view.kind === "error") {
      return (
        <div className="border-border bg-card flex flex-col items-start gap-4 border p-6">
          <p className="text-destructive text-sm leading-relaxed" role="alert">
            {view.message}
          </p>
          <Button
            onClick={() => {
              void refresh();
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            <RefreshCw aria-hidden="true" data-icon="inline-start" />
            Try again
          </Button>
        </div>
      );
    }

    const { data } = view;

    if (data.status === "idle") {
      return (
        <EmptyStateCard
          description="Shuffle your favorites to start cleaning up, or play anything on Spotify. Spotify also reports nothing playing during a private session."
          heading="Nothing playing"
          icon="idle"
          isMutating={isMutating}
          note={note}
          onPlayFavorites={() => {
            void playFavorites();
          }}
          onRefresh={() => {
            void refresh();
          }}
        />
      );
    }

    if (data.status === "non-track") {
      const copy = getNonTrackCopy(data.kind);

      return (
        <EmptyStateCard
          description={copy.description}
          heading={copy.heading}
          icon="non-track"
          onRefresh={() => {
            void refresh();
          }}
        />
      );
    }

    return (
      <TrackCard
        isMutating={isMutating}
        note={note}
        onSkip={() => {
          void skipToNext();
        }}
        onToggleFavorite={(track) => {
          void toggleFavorite(track);
        }}
        track={data.track}
      />
    );
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted-foreground truncate text-xs tracking-wider uppercase">
          {userName}
        </p>
        <Button
          disabled={isSigningOut}
          onClick={() => {
            void handleSignOut();
          }}
          size="xs"
          type="button"
          variant="ghost"
        >
          <LogOut aria-hidden="true" data-icon="inline-start" />
          {isSigningOut ? "Signing out..." : "Sign out"}
        </Button>
      </div>
      {signOutError === null ? null : (
        <p className="text-destructive text-xs" role="alert">
          {signOutError}
        </p>
      )}
      {renderContent()}
    </div>
  );
};
