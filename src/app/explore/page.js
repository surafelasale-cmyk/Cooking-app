import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/States";

export default async function ExplorePage({ searchParams }) {
  const params = await searchParams;
  const q = (params?.q || "").trim();
  const difficulty = (params?.difficulty || "").trim();

  const supabase = await createClient();
  let query = supabase
    .from("dishes")
    .select(
      "id, title, description, created_at, profiles(display_name), categories(name), recipe_versions(id, version_name, difficulty, prep_time_min, cook_time_min)"
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(30);

  if (q) {
    query = query.ilike("title", `%${q}%`);
  }

  const { data: dishes } = await query;

  const filtered = (dishes || []).filter((d) => {
    if (!difficulty) return true;
    return (d.recipe_versions || []).some((v) => v.difficulty === difficulty);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold text-stone-900">Explore Recipes</h1>
        <form className="flex flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search dishes..."
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          />
          <select
            name="difficulty"
            defaultValue={difficulty}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
          >
            Filter
          </button>
        </form>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dish) => {
            const v = dish.recipe_versions?.[0];
            return (
              <Link
                key={dish.id}
                href={`/recipes/${dish.id}`}
                className="rounded-xl border border-stone-200 bg-white p-5 transition hover:border-orange-300"
              >
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span>{dish.categories?.name || "General"}</span>
                  {v && <span className="capitalize">{v.difficulty}</span>}
                </div>
                <h2 className="mt-1 text-lg font-semibold text-stone-900">
                  {dish.title}
                </h2>
                {dish.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-stone-600">
                    {dish.description}
                  </p>
                )}
                <div className="mt-3 text-xs text-stone-500">
                  By {dish.profiles?.display_name || "Deleted user"}
                  {v && ` · ${v.prep_time_min + v.cook_time_min} min`}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No matching recipes"
          description="Try clearing your search or publish the first dish!"
          action={
            <Link
              href="/create"
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
            >
              Create a dish
            </Link>
          }
        />
      )}
    </div>
  );
}
