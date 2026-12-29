import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SectionHero from "@/components/SectionHero";
import { EmptyState } from "@/components/States";
import { IMAGES } from "@/lib/images";

export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <SectionHero
          image={IMAGES.saved}
          alt="Moody pasta on dark ceramic plate"
          eyebrow="Friends Collection"
          accentColor="text-[#D4A373]"
          title="Saved Recipes"
          description="Saved recipes are visible only to you and approved friends."
        />
        <EmptyState
          title="Sign in required"
          description="Sign in to view and manage your saved recipes."
          action={
            <Link
              href="/login"
              className="rounded-full bg-[#C86D51] px-5 py-2 text-sm font-semibold text-[#121210] hover:bg-[#D4A373]"
            >
              Sign in
            </Link>
          }
        />
      </div>
    );
  }

  const { data: savedRaw } = await supabase
    .from("saved_recipes")
    .select(
      "version_id, created_at, recipe_versions(id, version_name, deleted_at, dishes(id, title, deleted_at))"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const saved = (savedRaw || []).filter(
    (item) =>
      item.recipe_versions &&
      !item.recipe_versions.deleted_at &&
      item.recipe_versions.dishes &&
      !item.recipe_versions.dishes.deleted_at
  );

  return (
    <div className="space-y-6">
      <SectionHero
        image={IMAGES.saved}
        alt="Moody pasta on dark ceramic plate"
        eyebrow="Friends Collection"
        accentColor="text-[#D4A373]"
        title="Saved Recipes"
        description="Your bookmarked dishes and favorite versions — visible only to approved friends."
      />
      {saved?.length ? (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((item) => (
            <Link
              key={item.version_id}
              href={`/recipes/${item.recipe_versions?.dishes?.id}?version=${item.version_id}`}
              className="rounded-xl border border-[#2A2A25] bg-[#1A1A17] p-5 transition hover:border-[#C86D51]"
            >
              <div className="font-editorial text-lg font-semibold text-[#F4F4F0]">
                {item.recipe_versions?.dishes?.title}
              </div>
              <div className="mt-1 text-xs uppercase tracking-wider text-[#D4A373]">
                {item.recipe_versions?.version_name}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No saved recipes yet"
          description="Save recipes from Explore or any recipe page to find them quickly here."
          action={
            <Link
              href="/explore"
              className="rounded-full bg-[#C86D51] px-5 py-2 text-sm font-semibold text-[#121210] hover:bg-[#D4A373]"
            >
              Explore recipes
            </Link>
          }
        />
      )}
    </div>
  );
}
