import { readFile } from "node:fs/promises";
import path from "node:path";

import { LOCAL_UPLOAD_DIR } from "@/features/admin/products/upload";

/**
 * Serves product images uploaded without Vercel Blob (local development and
 * the end-to-end tests). On Vercel uploads always go to Blob, so this is a 404.
 */
const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
// The upload action names files products/<uuid>.<ext>; nothing else is served.
const SAFE_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export async function GET(_request: Request, { params }: RouteContext<"/uploads/[...path]">) {
  const [folder, file, ...rest] = (await params).path;
  if (
    process.env.VERCEL ||
    folder !== "products" ||
    file === undefined ||
    rest.length > 0 ||
    !SAFE_NAME.test(file)
  ) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const body = await readFile(path.join(LOCAL_UPLOAD_DIR, "products", file));
    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream",
        // Names are random and never reused.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
