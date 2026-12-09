import { AlertTriangle } from "lucide-react";

/**
 * Rendered by the root layout when required environment variables are missing
 * so the app shows actionable setup instructions instead of a blank page.
 */
export function EnvSetupError({ errors }: { errors: string[] }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-2xl rounded-2xl border border-destructive/30 bg-card p-8 shadow-lg">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold text-foreground">Setup required</h1>
            <p className="text-sm text-muted-foreground">
              The app is missing environment variables.
            </p>
          </div>
        </div>

        <ul className="mb-6 space-y-2 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
          {errors.map((error) => (
            <li key={error} className="font-mono text-sm text-destructive">
              {error}
            </li>
          ))}
        </ul>

        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            Open <span className="font-medium text-foreground">Vercel → Project → Settings →
            Environment Variables</span> (or create <code className="rounded bg-muted px-1">.env.local</code>{" "}
            from <code className="rounded bg-muted px-1">.env.example</code> locally).
          </li>
          <li>Add every variable listed above with the value from Supabase → Settings → API.</li>
          <li>Redeploy the project (Vercel → Deployments → Redeploy).</li>
        </ol>

        <p className="mt-4 text-xs text-muted-foreground">
          See the README section “Environment variables” for where to find each value.
        </p>
      </div>
    </main>
  );
}
