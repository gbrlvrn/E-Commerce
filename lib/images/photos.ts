/**
 * Shared shape for Unsplash photography, used by the seed (product and
 * collection images) and by editorial pages. Pure module: no Next imports,
 * so the seed can run it under plain Node.
 */

export interface Photo {
  /** Unsplash image id, the part after "photo-" in images.unsplash.com URLs. */
  id: string;
  photographer: string;
  /** Unsplash username, for the credit link. */
  username: string;
  alt: string;
  blurDataUrl: string;
}

export type AspectRatio = "4:5" | "3:2" | "1:1";

const ratioSize: Record<AspectRatio, { width: number; height: number }> = {
  "4:5": { width: 1600, height: 2000 },
  "3:2": { width: 2400, height: 1600 },
  "1:1": { width: 1600, height: 1600 },
};

/**
 * Source URL for a photo cropped to an aspect ratio. Unsplash crops on its CDN;
 * next/image then resizes and converts it for each screen.
 */
export function unsplashSource(id: string, ratio: AspectRatio = "4:5") {
  const { width, height } = ratioSize[ratio];
  return {
    url: `https://images.unsplash.com/photo-${id}?w=${width}&h=${height}&fit=crop&crop=entropy&q=80&fm=jpg`,
    width,
    height,
  };
}

export function unsplashProfileUrl(username: string) {
  return `https://unsplash.com/@${username}?utm_source=ecommerce_demo&utm_medium=referral`;
}
