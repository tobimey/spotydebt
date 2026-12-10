"use client";

import {
  Check,
  Disc3,
  Heart,
  HeartOff,
  Music2,
  Play,
  Radio,
  RefreshCw,
  SkipForward,
} from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import type { NowPlayingTrack } from "@/lib/spotify-types";

const ALBUM_ART_SIZE = 288;

/**
 * Keyboard keys for the now-playing actions.
 */
export const SHORTCUT_KEYS = {
  add: "a",
  keep: "k",
  playFavorites: "p",
  remove: "r",
  skip: "s",
} as const;

interface ShortcutHintProps {
  shortcut: string;
}

/**
 * Shows the keyboard key for a button, only on devices with a precise pointer.
 *
 * @param props - The key to show.
 * @returns The key hint element.
 */
const ShortcutHint = ({ shortcut }: ShortcutHintProps) => (
  <kbd
    aria-hidden="true"
    className="ml-1 hidden border border-current/30 px-1 font-mono text-[0.625rem] leading-4 opacity-70 pointer-fine:inline"
  >
    {shortcut.toUpperCase()}
  </kbd>
);

interface NoteProps {
  note: string | null;
}

const Note = ({ note }: NoteProps) =>
  note === null ? null : (
    <output className="text-muted-foreground text-xs leading-relaxed">
      {note}
    </output>
  );

interface TrackCardProps {
  isMutating: boolean;
  note: string | null;
  onSkip: () => void;
  onToggleFavorite: (track: NowPlayingTrack) => void;
  track: NowPlayingTrack;
}

/**
 * Displays the currently playing track with album art and its two actions:
 * Remove or Keep for a favorite, Add or Skip for any other song.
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
        {track.isFavorite ? (
          <div className="grid grid-cols-2 gap-2">
            <Button
              aria-keyshortcuts={SHORTCUT_KEYS.remove.toUpperCase()}
              disabled={isMutating}
              onClick={() => {
                onToggleFavorite(track);
              }}
              type="button"
              variant="destructive"
            >
              <HeartOff aria-hidden="true" data-icon="inline-start" />
              Remove
              <ShortcutHint shortcut={SHORTCUT_KEYS.remove} />
            </Button>
            <Button
              aria-keyshortcuts={SHORTCUT_KEYS.keep.toUpperCase()}
              disabled={isMutating}
              onClick={onSkip}
              type="button"
            >
              <Check aria-hidden="true" data-icon="inline-start" />
              Keep
              <ShortcutHint shortcut={SHORTCUT_KEYS.keep} />
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              aria-keyshortcuts={SHORTCUT_KEYS.add.toUpperCase()}
              disabled={isMutating}
              onClick={() => {
                onToggleFavorite(track);
              }}
              type="button"
            >
              <Heart aria-hidden="true" data-icon="inline-start" />
              Add
              <ShortcutHint shortcut={SHORTCUT_KEYS.add} />
            </Button>
            <Button
              aria-keyshortcuts={SHORTCUT_KEYS.skip.toUpperCase()}
              disabled={isMutating}
              onClick={onSkip}
              type="button"
              variant="outline"
            >
              <SkipForward aria-hidden="true" data-icon="inline-start" />
              Skip
              <ShortcutHint shortcut={SHORTCUT_KEYS.skip} />
            </Button>
          </div>
        )}
        <p className="text-muted-foreground text-xs leading-relaxed">
          {track.isFavorite
            ? "Remove takes it out of your favorites and plays the next song. Keep leaves it and plays the next song."
            : "Add saves it to your favorites. Skip plays the next song."}
        </p>
        <Note note={note} />
      </div>
    </div>
  );
};

interface EmptyStateCardProps {
  description: string;
  heading: string;
  icon: "idle" | "non-track";
  isMutating?: boolean;
  note?: string | null;
  onPlayFavorites?: () => void;
  onRefresh: () => void;
}

/**
 * Displays an empty state when nothing is playing or a non-track item is active.
 * Offers to start playing the user's favorites when `onPlayFavorites` is given.
 *
 * @param props - Heading, description, icon kind, note, and action callbacks.
 * @returns The empty state card element.
 */
export const EmptyStateCard = ({
  description,
  heading,
  icon,
  isMutating = false,
  note = null,
  onPlayFavorites,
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
    <div className="flex flex-wrap gap-2">
      {onPlayFavorites === undefined ? null : (
        <Button
          aria-keyshortcuts={SHORTCUT_KEYS.playFavorites.toUpperCase()}
          disabled={isMutating}
          onClick={onPlayFavorites}
          size="sm"
          type="button"
        >
          <Play aria-hidden="true" data-icon="inline-start" />
          {isMutating ? "Starting..." : "Shuffle favorites"}
          <ShortcutHint shortcut={SHORTCUT_KEYS.playFavorites} />
        </Button>
      )}
      <Button onClick={onRefresh} size="sm" type="button" variant="outline">
        <RefreshCw aria-hidden="true" data-icon="inline-start" />
        Refresh
      </Button>
    </div>
    <Note note={note} />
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
