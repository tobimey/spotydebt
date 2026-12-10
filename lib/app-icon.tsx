import { ImageResponse } from "next/og";

/**
 * Background color of the app icon and installed app (matches the dark theme background).
 */
export const APP_BACKGROUND_COLOR = "#0c0a09";

const ICON_FOREGROUND_COLOR = "#fafaf9";
const HEART_SCALE = 0.55;

const HEART_PATH =
  "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.9 1.2 5.3 3 1.4-1.8 3.2-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z";

/**
 * Renders the Spotydebt app icon (a heart on the dark background) at the given square size.
 *
 * @param size - Width and height of the icon in pixels.
 * @returns A PNG image response.
 */
export const renderAppIcon = (size: number) => {
  const heartSize = Math.round(size * HEART_SCALE);

  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: APP_BACKGROUND_COLOR,
        display: "flex",
        height: "100%",
        justifyContent: "center",
        width: "100%",
      }}
    >
      <svg
        fill={ICON_FOREGROUND_COLOR}
        height={heartSize}
        viewBox="0 0 24 24"
        width={heartSize}
      >
        <path d={HEART_PATH} />
      </svg>
    </div>,
    { height: size, width: size }
  );
};
