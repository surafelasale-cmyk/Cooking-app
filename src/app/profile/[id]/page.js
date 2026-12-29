import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/States";

export default async function ProfilePage({ params }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name, status, created_at")
    .eq("id", id)
    .single();

  if (!profile) {
    return (
      <EmptyState
        title="Profile not found"
        description="This user may have removed their account."
      />
    );
  }

  const { data: dishes } = await supabase
    .from("dishes")
    .select("id, title, created_at")
    .eq("author_id", id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const { data: savedRaw } = await supabase
    .from("saved_recipes")
    .select(
      "version_id, recipe_versions(id, version_name, deleted_at, dishes(id, title, deleted_at))"
    )
    .eq("user_id", id);

  const saved = (savedRaw || []).filter(
    (item) =>
      item.recipe_versions &&
      !item.recipe_versions.deleted_at &&
      item.recipe_versions.dishes &&
      !item.recipe_versions.dishes.deleted_at
  );

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-stone-900">
          {profile.display_name}
        </h1>
        {profile.username && (
          <p className="text-sm text-stone-500">@{profile.username}</p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Public dishes</h2>
        {dishes?.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dishes.map((dish) => (
              <Link
                key={dish.id}
                href={`/recipes/${dish.id}`}
                className="rounded-xl border border-stone-200 bg-white p-4 hover:border-orange-300"
              >
                <div className="font-semibold text-stone-900">{dish.title}</div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState title="No dishes yet" description="This cook hasn't published any dishes yet." />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">
          Saved recipes <span className="text-xs font-normal text-stone-500">(friends only)</span>
        </h2>
        {saved?.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((item) => (
              <Link
                key={item.version_id}
                href={`/recipes/${item.recipe_versions?.dishes?.id}`}
                className="rounded-xl border border-stone-200 bg-white p-4 hover:border-orange-300"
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
            title="No visible saved recipes"
            description="Only approved friends can view saved lists."
          />
        )}
      </section>
    </div>
  );
}
