import { authError } from "../auth/guard";
import type { Bindings } from "../env";
import { sniffImage } from "../profile/data";
import type { C } from "./common";
import { b64, MAX_THUMB_BYTES } from "./safe-fetch";

/**
 * Cover images (paths) and thumbnails (resources).
 *
 * R2 is not enabled yet, so an image is stored as a same-origin `data:` URL in the row, the same way
 * fetched thumbnails already are (the admin CSP allows `data:` images). EVERYTHING that stores or
 * removes an image goes through `storeImage` / `removeImage` below: moving to R2 later means changing
 * those two functions (put the bytes in the bucket, return its public URL, delete the object) and
 * nothing else.
 */
export const IMAGE_MAX_BYTES = MAX_THUMB_BYTES; // 150 KB

export type StoredImage = { url: string };

/** Validates (png, jpeg or webp by magic bytes, at most 150 KB) and stores. Null = not an accepted image. */
export async function storeImage(
  _env: Bindings,
  _where: { kind: "path-cover" | "resource-thumbnail"; id: string },
  bytes: Uint8Array,
): Promise<StoredImage | null> {
  if (bytes.byteLength === 0 || bytes.byteLength > IMAGE_MAX_BYTES) return null;
  const type = sniffImage(bytes);
  if (!type) return null;
  return { url: `data:${type};base64,${b64(bytes)}` };
}

/** Deletes whatever `storeImage` stored for this row. Nothing to delete while the image lives in the row. */
export async function removeImage(
  _env: Bindings,
  _where: { kind: "path-cover" | "resource-thumbnail"; id: string },
): Promise<void> {}

/**
 * Reads the request body as an image. The body IS the image (Content-Type image/*), as for profile
 * photos. Returns the stored image, or the error response to send.
 */
export async function readImageUpload(
  c: C,
  where: { kind: "path-cover" | "resource-thumbnail"; id: string },
): Promise<{ image: StoredImage } | { res: Response }> {
  const declared = Number(c.req.header("content-length"));
  const tooBig = () =>
    c.json(
      authError("image_too_large", "That image is over 150 KB. Use a smaller one.", {
        fieldErrors: { image: "That image is over 150 KB." },
      }),
      413,
    );
  if (Number.isFinite(declared) && declared > IMAGE_MAX_BYTES) return { res: tooBig() };
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  if (bytes.byteLength > IMAGE_MAX_BYTES) return { res: tooBig() };
  const image = await storeImage(c.env, where, bytes);
  if (!image)
    return {
      res: c.json(
        authError("image_invalid", "Use a PNG, JPEG or WebP image.", {
          fieldErrors: { image: "Use a PNG, JPEG or WebP image." },
        }),
        400,
      ),
    };
  return { image };
}
