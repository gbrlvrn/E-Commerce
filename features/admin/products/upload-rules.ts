/** Image upload rules from the spec, shared by the drop zone (early feedback) and the server (the real check). */

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MIN_IMAGE_EDGE = 800;

export function fileProblem(file: { name: string; type: string; size: number }): string | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return `${file.name} isn’t a JPEG, PNG or WebP image.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `${file.name} is ${(file.size / 1024 / 1024).toFixed(1)} MB. Images can be at most 4 MB.`;
  }
  if (file.size === 0) return `${file.name} is empty.`;
  return null;
}

export function dimensionProblem(name: string, width: number, height: number): string | null {
  if (width < MIN_IMAGE_EDGE || height < MIN_IMAGE_EDGE) {
    return `${name} is ${width}×${height}px. Both sides need to be at least ${MIN_IMAGE_EDGE}px so it stays sharp when zoomed.`;
  }
  return null;
}

export interface UploadedImage {
  url: string;
  width: number;
  height: number;
  blurDataUrl: string;
}
