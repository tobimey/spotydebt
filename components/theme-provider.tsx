"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

// oxlint-disable-next-line react-doctor/no-hydration-branch-on-browser-global
const isServer = typeof window === "undefined";

const clientScriptProps = { type: "application/json" } as const;

/**
 * Provides light, dark, and system theme state across the application.
 *
 * The next-themes bootstrap script only needs to run from the server HTML.
 * On the client it is marked as a non-executable data block, because React
 * warns about any executable `<script>` it renders there. The script already
 * sets `suppressHydrationWarning`, so the differing `type` does not mismatch.
 *
 * @param props - Configuration props forwarded to `next-themes`.
 * @returns The theme context provider wrapping child components.
 */
export const ThemeProvider = ({
  children,
  scriptProps,
  ...props
}: ComponentProps<typeof NextThemesProvider>) => (
  <NextThemesProvider
    {...props}
    scriptProps={
      isServer ? scriptProps : { ...scriptProps, ...clientScriptProps }
    }
  >
    {children}
  </NextThemesProvider>
);
