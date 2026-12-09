"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { completeSchoolSetup } from "@/lib/auth/setup-actions";

export function FinishSetupButton({ disabled }: { disabled: boolean }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <Button
      size="lg"
      disabled={disabled || pending}
      onClick={() =>
        startTransition(async () => {
          const result = await completeSchoolSetup();
          if (result.error) {
            toast.error(result.error);
            return;
          }
          toast.success("Setup complete — welcome aboard!");
          router.push("/dashboard");
          router.refresh();
        })
      }
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <CheckCircle2 className="h-4 w-4" aria-hidden />
      )}
      {disabled ? "Finish the steps above first" : "Finish setup"}
    </Button>
  );
}
