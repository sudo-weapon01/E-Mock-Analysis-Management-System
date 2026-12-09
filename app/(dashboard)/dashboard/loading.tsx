import { SkeletonBlock } from "@/components/ui/loading";

/** Route-level loading state — keeps navigation instant with a shimmering shell. */
export default function Loading() {
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="relative overflow-hidden rounded-3xl">
        <SkeletonBlock className="h-40 w-full rounded-3xl" />
        <div className="absolute bottom-4 left-5 space-y-2">
          <div className="h-4 w-48 rounded-full bg-white/30" />
          <div className="h-3 w-72 rounded-full bg-white/20" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBlock key={i} className="h-28 w-full" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <SkeletonBlock className="h-80 lg:col-span-2" />
        <SkeletonBlock className="h-80" />
      </div>
    </div>
  );
}
