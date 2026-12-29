import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AdminControls from "@/components/AdminControls";
import { EmptyState } from "@/components/States";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <EmptyState
        title="Admin access required"
        description="Sign in as Super Admin to manage registrations, invite links, exports, and audit logs."
        action={
          <Link
            href="/login"
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white"
          >
            Sign in
          </Link>
        }
      />
    );
  }

  const { data: me } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (!me || me.role !== "super_admin" || me.status !== "approved") {
    return (
      <EmptyState
        title="Restricted area"
        description="Only the Super Admin can access this dashboard."
      />
    );
  }

  const [{ data: pending }, { data: inviteLinks }, { data: logs }] =
    await Promise.all([
      supabase
        .from("registration_requests")
        .select("id, user_id, created_at, profiles(display_name)")
        .eq("status", "pending")
        .order("created_at", { ascending: false }),
      supabase
        .from("invite_links")
        .select("id, label, is_active, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("audit_logs")
        .select("id, action, target_type, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-stone-900">Admin Dashboard</h1>
        <a
          href="/api/admin/export"
          className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50"
        >
          Export data (JSON)
        </a>
      </div>

      <AdminControls pending={pending || []} inviteLinks={inviteLinks || []} />

      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Recent audit logs</h2>
        {logs?.length ? (
          <ul className="divide-y divide-stone-100 text-sm">
            {logs.map((log) => (
              <li key={log.id} className="flex justify-between py-2">
                <span className="font-mono text-xs text-stone-800">{log.action}</span>
                <span className="text-xs text-stone-500">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-stone-500">No audit logs recorded yet.</p>
        )}
      </section>
    </div>
  );
}
