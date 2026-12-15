/**
 * Photo credits, grouped by photographer, built from the same data the seed
 * and editorial pages use, so a new photo can't ship without its credit.
 */
import { collectionPhotos, productPhotos } from "../../db/seed/photos-data.ts";
import type { Photo } from "../images/photos.ts";
import { editorialPhotos } from "./editorial-photos.ts";

export interface PhotoCredit {
  photographer: string;
  username: string;
  photos: { id: string; alt: string }[];
}

export function photoCredits(): PhotoCredit[] {
  const all: Photo[] = [
    ...Object.values(editorialPhotos),
    ...Object.values(collectionPhotos),
    ...Object.values(productPhotos).flat(),
  ];
  const byUser = new Map<string, PhotoCredit>();
  for (const photo of all) {
    const credit = byUser.get(photo.username) ?? {
      photographer: photo.photographer,
      username: photo.username,
      photos: [],
    };
    if (!credit.photos.some((existing) => existing.id === photo.id))
      credit.photos.push({ id: photo.id, alt: photo.alt });
    byUser.set(photo.username, credit);
  }
  return [...byUser.values()].sort((a, b) => a.photographer.localeCompare(b.photographer));
}
