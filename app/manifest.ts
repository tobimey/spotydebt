import type { MetadataRoute } from "next";

import { APP_BACKGROUND_COLOR } from "@/lib/app-icon";

/**
 * Web app manifest so Spotyfav can be installed to a phone's home screen or as a desktop app.
 *
 * @returns The manifest.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: APP_BACKGROUND_COLOR,
    description: "Clean up your Spotify favorites while you listen.",
    display: "standalone",
    icons: [
      { purpose: "any", sizes: "512x512", src: "/icon", type: "image/png" },
      {
        purpose: "maskable",
        sizes: "512x512",
        src: "/icon",
        type: "image/png",
      },
    ],
    name: "Spotyfav",
    short_name: "Spotyfav",
    start_url: "/",
    theme_color: APP_BACKGROUND_COLOR,
  };
}
