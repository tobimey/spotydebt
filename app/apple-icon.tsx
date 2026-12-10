import { renderAppIcon } from "@/lib/app-icon";

const APPLE_ICON_SIZE = 180;

export const size = { height: APPLE_ICON_SIZE, width: APPLE_ICON_SIZE };
export const contentType = "image/png";

/**
 * Home screen icon for iOS.
 *
 * @returns The 180px PNG icon.
 */
export default function AppleIcon() {
  return renderAppIcon(APPLE_ICON_SIZE);
}
