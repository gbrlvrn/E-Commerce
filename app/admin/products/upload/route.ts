import { adminActor } from "@/features/admin/guard";
import { recordAudit } from "@/features/admin/audit";
import { storeProductImage } from "@/features/admin/products/upload";
import { MAX_UPLOAD_BYTES } from "@/features/admin/products/upload-rules";
import { db } from "@/db/client";
import { env } from "@/lib/env";

/**
 * Image uploads go through a Route Handler rather than a Server Action:
 * Server Actions cap request bodies at 1 MB by default and the spec allows 4 MB.
 */
export async function POST(request: Request) {
  // Cookies are SameSite=Lax, so a cross-site form can't carry the session; refuse other origins anyway.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(env.NEXT_PUBLIC_SITE_URL).origin) {
    return Response.json({ error: "Uploads must come from this site." }, { status: 403 });
  }
  const actor = await adminActor("products:write");
  if (actor.error !== undefined) return Response.json({ error: actor.error }, { status: 403 });

  const length = Number(request.headers.get("content-length") ?? 0);
  // Multipart framing adds a little on top of the file itself.
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) {
    return Response.json({ error: "Images can be at most 4 MB." }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose an image to upload." }, { status: 400 });

  const result = await storeProductImage(file);
  if (!result.ok) return Response.json({ error: result.error }, { status: 422 });

  await recordAudit(db, actor.user, [
    {
      action: "media.uploaded",
      entityType: "media",
      entityId: result.data.url,
      after: { name: file.name, bytes: file.size, width: result.data.width, height: result.data.height },
    },
  ]);
  return Response.json(result.data, { status: 201 });
}
