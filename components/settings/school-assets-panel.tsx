"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, Loader2, PenLine, Stamp, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  removeSchoolAsset,
  uploadSchoolAsset,
  type ManageState,
} from "@/app/(dashboard)/settings/manage-actions";

const initialState: ManageState = { error: null };

const TILES = [
  {
    kind: "logo" as const,
    label: "School logo",
    hint: "Square PNG or JPG. Appears on report cards, broadsheets and the sidebar.",
    icon: ImageIcon,
  },
  {
    kind: "signature" as const,
    label: "Head teacher signature",
    hint: "Transparent PNG looks best. Printed above the head teacher's name.",
    icon: PenLine,
  },
  {
    kind: "stamp" as const,
    label: "School stamp",
    hint: "Round stamp image, printed next to the signature on every report card.",
    icon: Stamp,
  },
];

function AssetTile({
  kind,
  label,
  hint,
  icon: Icon,
  url,
  canEdit,
}: {
  kind: "logo" | "signature" | "stamp";
  label: string;
  hint: string;
  icon: typeof ImageIcon;
  url: string | null;
  canEdit: boolean;
}) {
  const action = uploadSchoolAsset.bind(null, kind);
  const [state, formAction, pending] = useActionState(action, initialState);
  const [preview, setPreview] = useState<string | null>(url);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (state.message) {
      toast.success(state.message);
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{label}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-muted/40">
          {preview ? (
            <Image
              src={preview}
              alt={label}
              fill
              sizes="96px"
              className="object-contain p-1"
              unoptimized
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
              Not set
            </span>
          )}
        </div>

        {canEdit ? (
          <form action={formAction} className="min-w-0 flex-1 space-y-2">
            <input
              ref={inputRef}
              type="file"
              name="file"
              accept="image/png,image/jpeg,image/webp"
              required
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) setPreview(URL.createObjectURL(file));
              }}
              className="block w-full cursor-pointer rounded-md border border-border bg-background p-1.5 text-xs file:mr-2 file:rounded file:border-0 file:bg-primary/10 file:px-2 file:py-1 file:text-xs file:font-medium file:text-primary"
              aria-label={`Upload ${label}`}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden />
                )}
                {pending ? "Uploading…" : "Upload"}
              </Button>
              {preview ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={removing}
                  onClick={async () => {
                    setRemoving(true);
                    const result = await removeSchoolAsset(kind);
                    setRemoving(false);
                    if (result.error) {
                      toast.error(result.error);
                      return;
                    }
                    setPreview(null);
                    if (inputRef.current) inputRef.current.value = "";
                    toast.success("Removed.");
                    router.refresh();
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                </Button>
              ) : null}
            </div>
            {state.error ? (
              <Alert variant="destructive" className="py-2">
                <AlertDescription className="text-xs">{state.error}</AlertDescription>
              </Alert>
            ) : null}
          </form>
        ) : (
          <p className="text-xs text-muted-foreground">
            Only the school administrator can change this.
          </p>
        )}
      </div>
    </div>
  );
}

export function SchoolAssetsPanel({
  urls,
  canEdit,
}: {
  urls: { logo: string | null; signature: string | null; stamp: string | null };
  canEdit: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Report card branding</CardTitle>
        <CardDescription>
          The logo, head teacher signature and school stamp printed on every report card and
          broadsheet. Images are stored privately per school and served through signed links.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 lg:grid-cols-3">
        {TILES.map((tile) => (
          <AssetTile
            key={tile.kind}
            kind={tile.kind}
            label={tile.label}
            hint={tile.hint}
            icon={tile.icon}
            url={urls[tile.kind]}
            canEdit={canEdit}
          />
        ))}
      </CardContent>
    </Card>
  );
}
