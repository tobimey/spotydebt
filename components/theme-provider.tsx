"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Provides light, dark, and system theme state across the application.
 *
 * @param props - Configuration props forwarded to `next-themes`.
 * @returns The theme context provider wrapping child components.
 */
export const ThemeProvider = ({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) => (
  <NextThemesProvider {...props}>{children}</NextThemesProvider>
);
