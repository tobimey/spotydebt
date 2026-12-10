import type { Metadata, Viewport } from "next";
import { Geist_Mono, Geist_Pixel } from "next/font/google";

import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { APP_BACKGROUND_COLOR } from "@/lib/app-icon";
import { cn } from "@/lib/utils";

import "./globals.css";

const geistPixel = Geist_Pixel({
  adjustFontFallback: false,
  axes: ["ELSH"],
  subsets: ["latin"],
  variable: "--font-geist-pixel",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  appleWebApp: { statusBarStyle: "black-translucent", title: "Spotydebt" },
  description: "Clean up your Spotify favorites while you listen.",
  title: "Spotydebt",
};

export const viewport: Viewport = {
  themeColor: [
    { color: "#ffffff", media: "(prefers-color-scheme: light)" },
    { color: APP_BACKGROUND_COLOR, media: "(prefers-color-scheme: dark)" },
  ],
};

/**
 * Root layout component that configures fonts, theming, tooltips, and Base UI portal isolation.
 *
 * @param props - The layout props containing nested route children.
 * @returns The rendered HTML document wrapper.
 */
export default function RootLayout(props: LayoutProps<"/">) {
  return (
    <html
      className={cn(
        "h-full antialiased",
        geistPixel.variable,
        geistMono.variable
      )}
      lang="en"
      suppressHydrationWarning
    >
      <body className="relative flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          disableTransitionOnChange
          enableSystem
        >
          <TooltipProvider>
            <div className="isolate flex flex-1 flex-col">{props.children}</div>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
