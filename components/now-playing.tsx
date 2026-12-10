"use client";

import { LogOut, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  EmptyStateCard,
  NowPlayingSkeleton,
  TrackCard,
} from "@/components/now-playing-views";
import { Button } from "@/components/ui/button";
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

  const {
    clearScheduledRefresh,
    isMutating,
    note,
    refresh,
    skipToNext,
    toggleFavorite,
    view,
  } = useNowPlaying();

  const handleSignOut = async () => {
    setIsSigningOut(true);
    clearScheduledRefresh();

    try {
      await authClient.signOut();
    } catch {
      setIsSigningOut(false);
    }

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
          description="Start playing a song on any Spotify device. Spotify also reports nothing playing during a private session or when no device is active."
          heading="Nothing playing"
          icon="idle"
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
      {renderContent()}
    </div>
  );
};
