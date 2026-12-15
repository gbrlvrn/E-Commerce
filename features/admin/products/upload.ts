import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { put } from "@vercel/blob";
import sharp, { type Metadata } from "sharp";

import { isServiceConfigured, serviceEnv } from "@/lib/env";
import { fail, ok, type Result } from "@/lib/result";

import { dimensionProblem, fileProblem, MAX_UPLOAD_BYTES, type UploadedImage } from "./upload-rules";

/** Decompression-bomb guard: a 4 MB file can still claim gigapixels. */
const MAX_INPUT_PIXELS = 40_000_000;

const outputs = {
  jpeg: { ext: "jpg", contentType: "image/jpeg" },
  png: { ext: "png", contentType: "image/png" },
  webp: { ext: "webp", contentType: "image/webp" },
} as const;

function isAccepted(format: string): format is keyof typeof outputs {
  return format in outputs;
}

/**
 * Checks an upload by its bytes (not its name or declared type), re-encodes it
 * to drop EXIF data such as GPS position, and stores it: Vercel Blob when a
 * token is set, otherwise the local .uploads folder (never on Vercel).
 */
export async function storeProductImage(file: File): Promise<Result<UploadedImage>> {
  const problem = fileProblem(file);
  if (problem) return fail(problem);
  if (file.size > MAX_UPLOAD_BYTES) return fail("Images can be at most 4 MB.");

  const input = Buffer.from(await file.arrayBuffer());
  let metadata: Metadata;
  try {
    metadata = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    return fail(`${file.name} couldn’t be read as an image. Export it again as JPEG, PNG or WebP.`);
  }
  if (!isAccepted(metadata.format)) return fail(`${file.name} isn’t a JPEG, PNG or WebP image.`);
  const { width, height } = metadata.autoOrient;
  const tooSmall = dimensionProblem(file.name, width, height);
  if (tooSmall) return fail(tooSmall);

  const format = metadata.format;
  const pipeline = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).autoOrient();
  const output = await (
    format === "png"
      ? pipeline.png({ compressionLevel: 9 })
      : format === "webp"
        ? pipeline.webp({ quality: 88 })
        : pipeline.jpeg({ quality: 88, mozjpeg: true })
  ).toBuffer();
  const blur = await sharp(output).resize(16, 16, { fit: "inside" }).webp({ quality: 40 }).toBuffer();

  const { ext, contentType } = outputs[format];
  const name = `products/${randomUUID()}.${ext}`;
  const url = await save(name, output, contentType);
  if (!url) {
    return fail("Image storage isn’t set up. Add BLOB_READ_WRITE_TOKEN to the environment to upload images.");
  }
  return ok({ url, width, height, blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}` });
}

/** Where uploads go without Blob. Read back by app/uploads/[...path]/route.ts. */
export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".uploads");

async function save(name: string, body: Buffer, contentType: string): Promise<string | null> {
  if (isServiceConfigured("blob")) {
    const { BLOB_READ_WRITE_TOKEN } = serviceEnv("blob");
    const blob = await put(name, body, {
      access: "public",
      contentType,
      token: BLOB_READ_WRITE_TOKEN,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return blob.url;
  }
  // Local fallback (development and the end-to-end tests' production build): written to the
  // gitignored .uploads folder and served by app/uploads/[...path]/route.ts. Not public/, because
  // `next start` only serves files that were there at build time. Vercel's filesystem is
  // read-only, so there it's Blob or nothing.
  if (process.env.VERCEL) return null;
  const target = path.join(LOCAL_UPLOAD_DIR, name);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, body);
  return `/uploads/${name}`;
}
