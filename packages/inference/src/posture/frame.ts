/** VisionCamera `Frame.orientation`: how the pixel data is rotated relative to upright. */
export type FrameOrientation = "up" | "right" | "down" | "left";

/**
 * Map a normalized point in the raw buffer to the upright image.
 *
 * Uses the EXIF reading VisionCamera applies on iOS (`right` = 0th row on the
 * visual right). Capture requests physically rotated buffers, so this only
 * runs when a device ignores that request.
 */
export function bufferPointToUpright(
  x: number,
  y: number,
  orientation: FrameOrientation,
  isMirrored = false,
): { x: number; y: number } {
  let ux: number;
  let uy: number;
  switch (orientation) {
    case "right":
      ux = 1 - y;
      uy = x;
      break;
    case "left":
      ux = y;
      uy = 1 - x;
      break;
    case "down":
      ux = 1 - x;
      uy = 1 - y;
      break;
    default:
      ux = x;
      uy = y;
  }
  return { x: isMirrored ? 1 - ux : ux, y: uy };
}

export function uprightAspect(
  width: number,
  height: number,
  orientation: FrameOrientation,
): number {
  if (width <= 0 || height <= 0) return 1;
  const sideways = orientation === "left" || orientation === "right";
  return sideways ? height / width : width / height;
}

/**
 * Rotate an interleaved RGB square buffer to upright.
 * Square input keeps the output size fixed for every orientation.
 */
export function rotateSquareRgbToUpright(
  rgb: Uint8Array,
  size: number,
  orientation: FrameOrientation,
): Uint8Array {
  if (orientation === "up") return rgb;
  const out = new Uint8Array(size * size * 3);
  const last = size - 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sx: number;
      let sy: number;
      switch (orientation) {
        case "right":
          sx = y;
          sy = last - x;
          break;
        case "left":
          sx = last - y;
          sy = x;
          break;
        default:
          sx = last - x;
          sy = last - y;
      }
      const src = (sy * size + sx) * 3;
      const dst = (y * size + x) * 3;
      out[dst] = rgb[src] ?? 0;
      out[dst + 1] = rgb[src + 1] ?? 0;
      out[dst + 2] = rgb[src + 2] ?? 0;
    }
  }
  return out;
}

export interface CoverTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

/** Same fit as a `resizeMode="cover"` camera preview. */
export function coverTransform(
  aspect: number,
  viewWidth: number,
  viewHeight: number,
): CoverTransform {
  const imageWidth = aspect;
  const imageHeight = 1;
  const scale = Math.max(viewWidth / imageWidth, viewHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    scale,
    offsetX: (viewWidth - width) / 2,
    offsetY: (viewHeight - height) / 2,
    width,
    height,
  };
}

export function projectToView(
  x: number,
  y: number,
  transform: CoverTransform,
): { x: number; y: number } {
  return {
    x: transform.offsetX + x * transform.width,
    y: transform.offsetY + y * transform.height,
  };
}
