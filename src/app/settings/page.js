import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SettingsForm from "@/components/SettingsForm";
import { EmptyState } from "@/components/States";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-stone-900">Settings</h1>
        <EmptyState
          title="Sign in required"
          description="Sign in to manage your display name, unit preferences, language, and password."
          action={
            <Link
              href="/login"
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
            >
              Sign in
            </Link>
          }
        />
      </div>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Settings</h1>
      {profile ? (
        <SettingsForm profile={profile} email={user.email} />
      ) : (
        <EmptyState title="Profile not found" description="Try signing out and back in." />
      )}
    </div>
  );
}
