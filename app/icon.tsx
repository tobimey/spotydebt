import { renderAppIcon } from "@/lib/app-icon";

const ICON_SIZE = 512;

export const size = { height: ICON_SIZE, width: ICON_SIZE };
export const contentType = "image/png";

/**
 * App icon used by browsers and the installed web app.
 *
 * @returns The 512px PNG icon.
 */
export default function Icon() {
  return renderAppIcon(ICON_SIZE);
}
