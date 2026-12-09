import { getDemoDataset } from "@/lib/demo/dataset";
import type { Dataset } from "@/lib/data/types";

/**
 * Demo-only dataset accessor for public/preview surfaces.
 *
 * `loadResultsDataset()` (lib/data/results.ts) is server-only and reads the
 * signed-in school's rows. Pages that must render without a session (the design
 * showcase) use this instead — same shapes, always demo data, never a query.
 */
export function loadResultsDataset(): Dataset {
  return getDemoDataset();
}
