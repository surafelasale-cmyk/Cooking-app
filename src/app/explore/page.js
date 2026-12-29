import Link from "next/link";
import { Star, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/States";
import SectionHero from "@/components/SectionHero";
import { IMAGES, getDishCoverImage } from "@/lib/images";
import { getLocale } from "@/lib/i18n";
import { translateFoodText, translateDifficulty } from "@/lib/amharicNames";

export const dynamic = "force-dynamic";

export default async function ExplorePage({ searchParams }) {
  const locale = await getLocale();
  const params = await searchParams;
  const q = (params?.q || "").trim();
  const difficulty = (params?.difficulty || "").trim();
  const category = (params?.category || "").trim();
  const maxTime = params?.maxTime ? Number(params.maxTime) : null;
  const sort = (params?.sort || "newest").trim();

  const supabase = await createClient();

  const [{ data: categories }, dishesRes] = await Promise.all([
    supabase.from("categories").select("id, name").order("name"),
    (() => {
      let query = supabase
        .from("dishes")
        .select(
          "id, title, description, category_id, created_at, profiles(display_name), categories(id, name), recipe_versions(id, version_name, difficulty, prep_time_min, cook_time_min, ratings(stars))"
        )
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(60);

      if (q) {
        query = query.ilike("title", `%${q}%`);
      }
      if (category) {
        query = query.eq("category_id", category);
      }
      return query;
    })(),
  ]);

  let filtered = (dishesRes.data || []).filter((d) => {
    const versions = d.recipe_versions || [];
    if (difficulty && !versions.some((v) => v.difficulty === difficulty)) {
      return false;
    }
    if (
      maxTime &&
      !versions.some((v) => (v.prep_time_min || 0) + (v.cook_time_min || 0) <= maxTime)
    ) {
      return false;
    }
    return true;
  });

  if (sort === "rating") {
    filtered = [...filtered].sort((a, b) => {
      const ra = (a.recipe_versions || []).flatMap((v) => v.ratings || []);
      const rb = (b.recipe_versions || []).flatMap((v) => v.ratings || []);
      const avgA = ra.length ? ra.reduce((s, r) => s + r.stars, 0) / ra.length : 0;
      const avgB = rb.length ? rb.reduce((s, r) => s + r.stars, 0) / rb.length : 0;
      if (avgB !== avgA) return avgB - avgA;
      return rb.length - ra.length;
    });
  }

  return (
    <div className="space-y-6">
      <SectionHero
        image={IMAGES.explore}
        alt="Dark moody ramen bowl"
        eyebrow={locale === "am" ? "የጋራ የምግብ ደብተር" : "Community Cookbook"}
        title={locale === "am" ? "ምግቦች" : "Explore Recipes"}
        description={
          locale === "am"
            ? "ምግቦችን በስም፣ በዓይነት፣ በሰዓት ወይም በቅለት ፈልግ።"
            : "Search dishes and versions, filter by time, category, or difficulty, and discover top-rated favorites."
        }
      >
        <Link
          href="/create"
          className="inline-flex rounded-full bg-[#C86D51] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#121210] hover:bg-[#D4A373] transition-colors"
        >
          + Create dish
        </Link>
      </SectionHero>

      <form className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6 rounded-2xl border border-[#2A2A25] bg-[#1A1A17] p-3.5">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search dishes..."
          className="lg:col-span-2 w-full rounded-lg border px-3 py-2 text-sm"
        />
        <select
          name="category"
          defaultValue={category}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {(categories || []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="difficulty"
          defaultValue={difficulty}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">All difficulties</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
        <select
          name="maxTime"
          defaultValue={maxTime || ""}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">Any time</option>
          <option value="15">Under 15 min</option>
          <option value="30">Under 30 min</option>
          <option value="60">Under 1 hour</option>
        </select>
        <div className="flex gap-2">
          <select
            name="sort"
            defaultValue={sort}
            className="w-full rounded-lg border px-2.5 py-2 text-sm"
          >
            <option value="newest">Newest</option>
            <option value="rating">Top rated</option>
          </select>
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-[#C86D51] px-4 py-2 text-sm font-semibold text-[#121210] hover:bg-[#D4A373] transition-colors"
          >
            Go
          </button>
        </div>
      </form>

      {filtered.length > 0 ? (
        <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dish) => {
            const versions = dish.recipe_versions || [];
            const v = versions[0];
            const allRatings = versions.flatMap((ver) => ver.ratings || []);
            const avg =
              allRatings.length > 0
                ? (
                    allRatings.reduce((sum, r) => sum + r.stars, 0) /
                    allRatings.length
                  ).toFixed(1)
                : null;
            return (
              <Link
                key={dish.id}
                href={`/recipes/${dish.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#2A2A25] bg-[#1A1A17] transition duration-300 hover:border-[#C86D51]/70 hover:shadow-xl hover:shadow-black/40 min-w-0"
              >
                <div className="relative h-40 w-full overflow-hidden bg-[#151512]">
                  <img
                    src={getDishCoverImage(dish.title, dish.categories?.name)}
                    alt={dish.title}
                    className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A17] via-[#1A1A17]/20 to-transparent" />
                  <span className="absolute top-3 left-3 rounded-full border border-[#D4A373]/40 bg-[#121210]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D4A373]">
                    {translateFoodText(dish.categories?.name || "General", locale)}
                  </span>
                  {avg && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#121210]/80 px-2 py-0.5 text-xs font-medium text-[#D4A373]">
                      <Star className="h-3 w-3 fill-[#D4A373] text-[#D4A373]" aria-hidden="true" />
                      {avg}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 min-w-0">
                  <div className="min-w-0">
                    <h2 className="font-editorial text-lg font-semibold text-[#F4F4F0] group-hover:text-[#E5987E] transition-colors break-words">
                      {translateFoodText(dish.title, locale)}
                    </h2>
                    {dish.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#9E9E96]">
                        {dish.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#262621] pt-3 text-[11px] uppercase tracking-wider text-[#9E9E96]">
                    <span className="truncate">
                      {dish.profiles?.display_name || "Deleted user"}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {v && <span>{translateDifficulty(v.difficulty, locale)}</span>}
                      {v && (
                        <span className="inline-flex items-center gap-1 text-[#D4A373]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {(v.prep_time_min || 0) + (v.cook_time_min || 0)}m
                        </span>
                      )}
                      {versions.length > 1 && (
                        <span className="rounded bg-[#24241F] px-1.5 py-0.5 text-[10px] text-[#E6E6DE]">
                          {versions.length} ver
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No matching recipes"
          description="Try clearing your filters or publish a new dish!"
          action={
            <Link
              href="/explore"
              className="rounded-full bg-[#C86D51] px-5 py-2 text-sm font-semibold text-[#121210] hover:bg-[#D4A373]"
            >
              Reset filters
            </Link>
          }
        />
      )}
    </div>
  );
}
