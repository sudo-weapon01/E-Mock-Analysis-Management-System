import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Downloads a private Storage object and returns it as a data URI.
 * @react-pdf/renderer cannot follow our signed-URL auth flow reliably, so the
 * PDF embeds the bytes directly instead.
 */
export async function storageImageDataUri(
  bucket: "school-assets" | "student-photos",
  path: string | null,
): Promise<string | null> {
  if (!path) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.storage.from(bucket).download(path);
    if (error || !data) return null;

    const buffer = Buffer.from(await data.arrayBuffer());
    const contentType = data.type || "image/png";
    return `data:${contentType};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

/** `https://verify.example/verify/ABCDEFGHJK` for the QR payload. */
export function verificationUrl(code: string): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/verify/${code}`;
}
