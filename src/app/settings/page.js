import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SettingsForm from "@/components/SettingsForm";
import SectionHero from "@/components/SectionHero";
import { EmptyState } from "@/components/States";
import { IMAGES } from "@/lib/images";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <SectionHero
          image={IMAGES.settings}
          alt="Moody dim-lit culinary plating"
          eyebrow="Account Preferences"
          accentColor="text-[#D4A373]"
          title="Settings"
          description="Sign in to manage your display name, unit preferences, language, and password."
        />
        <EmptyState
          title="Sign in required"
          description="Sign in to edit your account settings."
          action={
            <Link
              href="/login"
              className="rounded-full bg-[#C86D51] px-5 py-2 text-sm font-semibold text-[#121210]"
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
      <SectionHero
        image={IMAGES.settings}
        alt="Moody dim-lit culinary plating"
        eyebrow="Account Preferences"
        accentColor="text-[#D4A373]"
        title="Settings"
        description="Customize your profile name, username, metric or imperial units, and language."
      />
      {profile ? (
        <SettingsForm profile={profile} email={user.email} />
      ) : (
        <EmptyState title="Profile not found" description="Try signing out and back in." />
      )}
    </div>
  );
}
