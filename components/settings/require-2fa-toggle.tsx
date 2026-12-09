"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toggleRequire2fa, type ToggleSecurityState } from "@/app/(dashboard)/settings/actions";

const initialState: ToggleSecurityState = { error: null, success: false };

export function Require2faToggle({ canEdit, enabled }: { canEdit: boolean; enabled: boolean }) {
  const [state, formAction, pending] = useActionState(toggleRequire2fa, initialState);

  useEffect(() => {
    if (state.success) toast.success("Security setting updated.");
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border p-4">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
        <div>
          <Label htmlFor="require-2fa" className="text-sm font-semibold">
            Require 2FA for school admins
          </Label>
          <p className="mt-1 text-sm text-muted-foreground">
            When on, administrators must complete two-factor authentication (TOTP) at every sign-in.
            Super Admin accounts always require 2FA.
          </p>
        </div>
      </div>
      <Switch
        id="require-2fa"
        checked={enabled}
        disabled={!canEdit || pending}
        aria-label="Require two-factor authentication"
        onCheckedChange={(checked) => {
          const fd = new FormData();
          fd.set("enabled", checked ? "on" : "off");
          void formAction(fd);
        }}
      />
    </div>
  );
}
