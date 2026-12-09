import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Signed URLs for private Storage assets. Both buckets are private (see the
 * migration), so every image on screen goes through a short-lived signed URL
 * generated on the server. Missing objects are simply omitted.
 */
export async function signedAssetUrls(
  bucket: "school-assets" | "student-photos",
  paths: Array<string | null | undefined>,
  expiresInSeconds = 60 * 60,
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter((path): path is string => Boolean(path))));
  if (unique.length === 0) return {};

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrls(unique, expiresInSeconds);
    if (error || !data) return {};

    const map: Record<string, string> = {};
    for (const entry of data) {
      if (entry.path && entry.signedUrl) map[entry.path] = entry.signedUrl;
    }
    return map;
  } catch {
    // Preview mode / unreachable storage: render the avatar fallback instead.
    return {};
  }
}

/** Storage object path convention enforced by the RLS policies: `{school_id}/...`. */
export function schoolAssetPath(
  schoolId: string,
  kind: "logo" | "signature" | "stamp",
  file: File,
) {
  const extension = (file.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${schoolId}/${kind}.${extension || "png"}`;
}

export function studentPhotoPath(schoolId: string, studentId: string, file: File) {
  const extension = (file.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${schoolId}/${studentId}.${extension || "png"}`;
}
