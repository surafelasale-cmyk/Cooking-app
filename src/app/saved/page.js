import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/States";

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-stone-900">Saved Recipes</h1>
        <EmptyState
          title="Sign in required"
          description="Saved recipes are visible only to you and approved friends."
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

  const { data: saved } = await supabase
    .from("saved_recipes")
    .select("version_id, created_at, recipe_versions(id, version_name, dishes(id, title))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Saved Recipes</h1>
      {saved?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((item) => (
            <Link
              key={item.version_id}
              href={`/recipes/${item.recipe_versions?.dishes?.id}`}
              className="rounded-xl border border-stone-200 bg-white p-5 hover:border-orange-300"
            >
              <div className="font-semibold text-stone-900">
                {item.recipe_versions?.dishes?.title}
              </div>
              <div className="text-sm text-stone-500">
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
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
            >
              Explore recipes
            </Link>
          }
        />
      )}
    </div>
  );
}
