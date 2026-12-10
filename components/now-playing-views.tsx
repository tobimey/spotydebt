"use client";

import {
  Disc3,
  Heart,
  HeartOff,
  Music2,
  Radio,
  RefreshCw,
  SkipForward,
} from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import type { NowPlayingTrack } from "@/lib/spotify-types";

const ALBUM_ART_SIZE = 288;

interface TrackCardProps {
  isMutating: boolean;
  note: string | null;
  onSkip: () => void;
  onToggleFavorite: (track: NowPlayingTrack) => void;
  track: NowPlayingTrack;
}

/**
 * Displays the currently playing track with album art and the favorites toggle button.
 *
 * @param props - Track data, mutation state, note, toggle and skip callbacks.
 * @returns The track card element.
 */
export const TrackCard = ({
  isMutating,
  note,
  onSkip,
  onToggleFavorite,
  track,
}: TrackCardProps) => {
  const artistText =
    track.artists.length > 0 ? track.artists.join(", ") : "Unknown artist";

  const buttonLabel = track.isFavorite
    ? "Remove from favorites"
    : "Add to favorites";

  return (
    <div className="border-border bg-card flex flex-col gap-6 border p-6">
      <div className="bg-muted relative aspect-square w-full overflow-hidden">
        {track.albumImageUrl !== null && track.albumImageUrl !== "" ? (
          <Image
            alt={`Album art for ${track.albumName || track.name}`}
            className="size-full object-cover"
            height={ALBUM_ART_SIZE}
            preload
            sizes="(max-width: 448px) 100vw, 400px"
            src={track.albumImageUrl}
            width={ALBUM_ART_SIZE}
          />
        ) : (
          <div className="text-muted-foreground flex h-full w-full items-center justify-center">
            <Music2 aria-hidden="true" className="size-12" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground text-xs tracking-widest uppercase">
            {track.isPlaying ? "Now playing" : "Paused"}
          </span>
          <span className="text-muted-foreground text-xs tracking-widest uppercase">
            {track.isFavorite ? "In favorites" : "Not in favorites"}
          </span>
        </div>
        <h2 className="font-heading text-xl font-semibold tracking-wide">
          {track.name}
        </h2>
        <p className="text-muted-foreground text-sm">{artistText}</p>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          className="w-full"
          disabled={isMutating}
          onClick={() => {
            onToggleFavorite(track);
          }}
          type="button"
          variant={track.isFavorite ? "destructive" : "default"}
        >
          {track.isFavorite ? (
            <HeartOff aria-hidden="true" data-icon="inline-start" />
          ) : (
            <Heart aria-hidden="true" data-icon="inline-start" />
          )}
          {buttonLabel}
        </Button>
        <Button
          className="w-full"
          disabled={isMutating}
          onClick={onSkip}
          type="button"
          variant="outline"
        >
          <SkipForward aria-hidden="true" data-icon="inline-start" />
          Next song
        </Button>
        {note === null ? null : (
          <output className="text-muted-foreground text-xs leading-relaxed">
            {note}
          </output>
        )}
      </div>
    </div>
  );
};

interface EmptyStateCardProps {
  description: string;
  heading: string;
  icon: "idle" | "non-track";
  onRefresh: () => void;
}

/**
 * Displays an empty state when nothing is playing or a non-track item is active.
 *
 * @param props - Heading, description, icon kind, and manual refresh callback.
 * @returns The empty state card element.
 */
export const EmptyStateCard = ({
  description,
  heading,
  icon,
  onRefresh,
}: EmptyStateCardProps) => (
  <div className="border-border bg-card flex flex-col items-start gap-4 border p-6">
    <div className="text-muted-foreground">
      {icon === "idle" ? (
        <Disc3 aria-hidden="true" className="size-8" />
      ) : (
        <Radio aria-hidden="true" className="size-8" />
      )}
    </div>
    <div className="flex flex-col gap-1.5">
      <h2 className="font-heading text-lg font-semibold tracking-wide">
        {heading}
      </h2>
      <p className="text-muted-foreground text-sm leading-relaxed">
        {description}
      </p>
    </div>
    <Button onClick={onRefresh} size="sm" type="button" variant="outline">
      <RefreshCw aria-hidden="true" data-icon="inline-start" />
      Refresh
    </Button>
  </div>
);

/**
 * Loading placeholder matching the track card layout.
 *
 * @returns The skeleton card element.
 */
export const NowPlayingSkeleton = () => (
  <div className="border-border bg-card flex flex-col gap-4 border p-6">
    <div className="bg-muted aspect-square w-full animate-pulse" />
    <div className="bg-muted h-5 w-2/3 animate-pulse" />
    <div className="bg-muted h-4 w-1/2 animate-pulse" />
  </div>
);
