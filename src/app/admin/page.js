import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AdminControls from "@/components/AdminControls";
import SectionHero from "@/components/SectionHero";
import { EmptyState } from "@/components/States";
import { IMAGES } from "@/lib/images";

export const dynamic = "force-dynamic";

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
            className="rounded-full bg-[#C86D51] px-5 py-2 text-sm font-semibold text-[#121210]"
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
      <SectionHero
        image={IMAGES.admin}
        alt="Dramatic dark culinary kitchen backdrop"
        eyebrow="Owner Control Room"
        accentColor="text-[#D4A373]"
        title="Admin Dashboard"
        description="Approve friends, rotate invite tokens, monitor audit logs, and export your full cookbook backup."
      >
        <a
          href="/api/admin/export"
          className="inline-flex rounded-full border border-[#D4A373]/50 bg-[#D4A373]/15 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#E6C39C] hover:bg-[#D4A373]/25"
        >
          Export data (JSON)
        </a>
      </SectionHero>

      <AdminControls pending={pending || []} inviteLinks={inviteLinks || []} />

      <section className="rounded-2xl border border-[#2A2A25] bg-[#1A1A17] p-6 space-y-3">
        <h2 className="font-editorial text-xl font-semibold text-[#F4F4F0]">
          Recent audit logs
        </h2>
        {logs?.length ? (
          <ul className="divide-y divide-[#262621] text-sm">
            {logs.map((log) => (
              <li key={log.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span className="font-mono text-xs text-[#E5987E]">{log.action}</span>
                <span className="text-xs text-[#9E9E96]">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[#9E9E96]">No audit logs recorded yet.</p>
        )}
      </section>
    </div>
  );
}
