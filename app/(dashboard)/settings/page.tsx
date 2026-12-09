import { requireSession } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SchoolProfileForm } from "@/components/settings/school-profile-form";
import { Require2faToggle } from "@/components/settings/require-2fa-toggle";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { DEMO_STAFF } from "@/lib/demo/preview";
import { getPreviewAccount } from "@/lib/demo/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { profile, school } = await requireSession();
  const supabase = await createClient();
  const canEdit = profile.role === "ADMIN";
  const preview = await getPreviewAccount();

  // Preview mode renders synthetic staff/counts (no reachable database).
  const users = preview ? DEMO_STAFF : (
    await supabase
      .from("profiles")
      .select("id, full_name, role, is_active")
      .eq("school_id", school!.id)
      .order("full_name")
  ).data;

  const classCount = preview
    ? 5
    : (await supabase.from("classes").select("id", { count: "exact", head: true }).eq("school_id", school!.id)).count;
  const subjectCount = preview
    ? 9
    : (await supabase.from("subjects").select("id", { count: "exact", head: true }).eq("school_id", school!.id)).count;
  const yearCount = preview
    ? 1
    : (await supabase.from("academic_years").select("id", { count: "exact", head: true }).eq("school_id", school!.id)).count;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          School profile, users, security and (from Phase 3) the full configuration suite.
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">School Profile</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card id="profile">
            <CardHeader>
              <CardTitle>School profile</CardTitle>
              <CardDescription>
                {canEdit
                  ? "Shown on report cards, broadsheets and printed reports."
                  : "Only school administrators can edit the profile."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SchoolProfileForm school={school!} canEdit={canEdit} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>School users</CardTitle>
              <CardDescription>
                {users?.length ?? 0} account(s) · {classCount ?? 0} classes · {subjectCount ?? 0}{" "}
                subjects · {yearCount ?? 0} academic year(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-2xl border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-muted-foreground">
                      <th className="px-4 py-2.5 font-medium">Name</th>
                      <th className="px-4 py-2.5 font-medium">Role</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(users ?? []).map((u) => (
                      <tr key={u.id} className="border-b last:border-0">
                        <td className="px-4 py-2.5 font-medium">{u.full_name || "—"}</td>
                        <td className="px-4 py-2.5">{ROLE_LABELS[u.role]}</td>
                        <td className="px-4 py-2.5">
                          <Badge variant={u.is_active ? "success" : "destructive"}>
                            {u.is_active ? "Active" : "Disabled"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                    {(users ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                          No users found.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Creating, editing and deactivating accounts (and password resets) become available
                in Phase 3 — accounts are created by administrators with the service role key.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>
                Session timeout, two-factor authentication and password policy.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border p-4">
                  <p className="text-sm font-semibold">Auto-logout</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Users are logged out after{" "}
                    <strong>{school!.session_timeout_minutes} minutes</strong> of inactivity (with a
                    1-minute warning).
                  </p>
                </div>
                <div className="rounded-2xl border p-4">
                  <p className="text-sm font-semibold">Password policy</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Minimum 8 characters with letters and numbers; common passwords blocked; forced
                    change on first login.
                  </p>
                </div>
              </div>

              <Require2faToggle canEdit={canEdit} enabled={school!.require_2fa} />

              <div className="rounded-2xl border bg-muted/40 p-4 text-sm text-muted-foreground">
                Theme: use the light/dark toggle in the page footer area of future releases; the
                system follows your device setting today.
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
