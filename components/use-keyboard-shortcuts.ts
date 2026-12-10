"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Map of lowercase single-character keys to the action they trigger.
 */
export type KeyboardShortcutMap = Partial<Record<string, () => void>>;

const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) {
    return true;
  }

  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
};

/**
 * Runs the matching action when a plain letter key is pressed anywhere on the page.
 * Ignores key repeats, modifier combinations, and keys typed into form fields.
 *
 * @param shortcuts - Actions keyed by lowercase letter; omit a key to disable it.
 */
export const useKeyboardShortcuts = (shortcuts: KeyboardShortcutMap) => {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const hasModifier =
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

    if (event.repeat || hasModifier || isTypingTarget(event.target)) {
      return;
    }

    const action = shortcuts[event.key.toLowerCase()];

    if (action === undefined) {
      return;
    }

    event.preventDefault();
    action();
  });

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
};
