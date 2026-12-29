import Link from "next/link";
import {
  Search,
  Sparkles,
  PlusCircle,
  Star,
  Clock,
  Bookmark,
  BookOpen,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { IMAGES, getDishCoverImage } from "@/lib/images";
import { getLocale, getMessages } from "@/lib/i18n";
import { translateFoodText, translateDifficulty } from "@/lib/amharicNames";
import LanguageToggle from "@/components/LanguageToggle";

export const dynamic = "force-dynamic";

function computeDishStats(dish) {
  const versions = dish.recipe_versions || [];
  const allRatings = versions.flatMap((v) => v.ratings || []);
  const ratingCount = allRatings.length;
  const avgRating =
    ratingCount > 0
      ? allRatings.reduce((sum, r) => sum + Number(r.stars || 0), 0) / ratingCount
      : 0;
  const firstVersion = versions[0] || null;
  const totalTime = firstVersion
    ? (firstVersion.prep_time_min || 0) + (firstVersion.cook_time_min || 0)
    : null;
  return { ratingCount, avgRating, firstVersion, totalTime, versionCount: versions.length };
}

function DishCard({ dish, locale = "en" }) {
  const { ratingCount, avgRating, firstVersion, totalTime, versionCount } =
    computeDishStats(dish);
  const imgSrc = getDishCoverImage(dish.title, dish.categories?.name);
  const displayTitle = translateFoodText(dish.title, locale);
  const displayCat = translateFoodText(dish.categories?.name || "Signature", locale);
  const displayDiff = firstVersion ? translateDifficulty(firstVersion.difficulty, locale) : "";

  return (
    <Link
      href={`/recipes/${dish.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#2A2A25] bg-[#1A1A17] transition duration-300 hover:border-[#C86D51]/70 hover:shadow-xl hover:shadow-black/40 min-w-0"
    >
      <div className="relative h-40 w-full overflow-hidden bg-[#151512]">
        <img
          src={imgSrc}
          alt={dish.title}
          className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A17] via-[#1A1A17]/20 to-transparent" />
        <span className="absolute top-3 left-3 rounded-full border border-[#D4A373]/40 bg-[#121210]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D4A373] backdrop-blur-sm">
          {displayCat}
        </span>
        {ratingCount > 0 && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#121210]/80 px-2 py-0.5 text-xs font-medium text-[#D4A373] backdrop-blur-sm">
            <Star className="h-3 w-3 fill-[#D4A373] text-[#D4A373]" aria-hidden="true" />
            {avgRating.toFixed(1)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 min-w-0">
        <div className="min-w-0">
          <h3 className="font-editorial text-lg font-semibold text-[#F4F4F0] group-hover:text-[#E5987E] transition-colors break-words">
            {displayTitle}
          </h3>
          {dish.description && (
            <p className="mt-1 line-clamp-2 text-xs text-[#9E9E96]">{dish.description}</p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#262621] pt-3 text-[11px] uppercase tracking-wider text-[#9E9E96]">
          <span className="truncate">
            {dish.profiles?.display_name || "Deleted user"}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {firstVersion && <span>{displayDiff}</span>}
            {totalTime != null && (
              <span className="inline-flex items-center gap-1 text-[#D4A373]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {totalTime}m
              </span>
            )}
            {versionCount > 1 && (
              <span className="rounded bg-[#24241F] px-1.5 py-0.5 text-[10px] text-[#E6E6DE]">
                {versionCount} ver
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export default async function HomePage() {
  const locale = await getLocale();
  const t = getMessages(locale).home;
  const navT = getMessages(locale).nav;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [catRes, recentRes] = await Promise.all([
    supabase.from("categories").select("id, name, slug").order("name").limit(12),
    supabase
      .from("dishes")
      .select(
        `
        id, title, description, author_id, created_at,
        profiles(display_name),
        categories(id, name),
        recipe_versions(id, version_name, difficulty, prep_time_min, cook_time_min, ratings(stars))
      `
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(24),
  ]);

  const categories = catRes.data || [];
  const allDishes = recentRes.data || [];
  const recentlyAdded = allDishes.slice(0, 6);

  const popularDishes = [...allDishes]
    .sort((a, b) => {
      const sa = computeDishStats(a);
      const sb = computeDishStats(b);
      if (sb.avgRating !== sa.avgRating) return sb.avgRating - sa.avgRating;
      return sb.ratingCount - sa.ratingCount;
    })
    .slice(0, 6);

  let savedRecipes = [];
  let myRecipes = [];

  if (user) {
    const [savedRes, myRes] = await Promise.all([
      supabase
        .from("saved_recipes")
        .select(
          "version_id, created_at, recipe_versions(id, version_name, deleted_at, dishes(id, title, deleted_at))"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(12),
      supabase
        .from("dishes")
        .select(
          "id, title, created_at, categories(name), recipe_versions(id, difficulty, prep_time_min, cook_time_min, ratings(stars)), profiles(display_name)"
        )
        .eq("author_id", user.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(4),
    ]);
    savedRecipes = (savedRes.data || [])
      .filter(
        (item) =>
          item.recipe_versions &&
          !item.recipe_versions.deleted_at &&
          item.recipe_versions.dishes &&
          !item.recipe_versions.dishes.deleted_at
      )
      .slice(0, 4);
    myRecipes = myRes.data || [];
  }

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Editorial Hero with moody feast photography */}
      <section className="relative overflow-hidden rounded-3xl border border-[#2A2A25] bg-[#1A1A17]">
        <img
          src={IMAGES.hero}
          alt="Moody editorial kitchen table feast"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121210]/95 via-[#121210]/75 to-[#121210]/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121210]/90 via-transparent to-[#121210]/20" />

        <div className="relative z-10 p-6 sm:p-10 lg:p-14">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4A373]">
              {t.eyebrow}
            </p>
            <LanguageToggle locale={locale} />
          </div>
          <h1 className="mt-3 font-editorial text-3xl sm:text-5xl lg:text-6xl font-semibold leading-tight tracking-tight text-[#F4F4F0] max-w-2xl">
            {t.heroTitle}
          </h1>
          <p className="mt-3 sm:mt-4 max-w-xl text-sm sm:text-base text-[#C9C9BE] leading-relaxed">
            {t.heroDescription}
          </p>

          {/* Search bar */}
          <form
            action="/explore"
            className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center max-w-xl"
          >
            <label htmlFor="home-search" className="sr-only">
              {t.searchBtn}
            </label>
            <input
              id="home-search"
              type="search"
              name="q"
              placeholder={t.searchPlaceholder}
              className="w-full flex-1 rounded-full border border-[#3A3A33] bg-[#121210]/85 px-4 py-3 text-sm text-[#F4F4F0] backdrop-blur-sm focus:border-[#D4A373] focus:outline-none focus:ring-2 focus:ring-[#D4A373]/30"
            />
            <button
              type="submit"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#C86D51] px-6 py-3 text-sm font-semibold text-[#121210] hover:bg-[#D4A373] transition-colors"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {t.searchBtn}
            </button>
          </form>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Link
              href="/assistant"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#D4A373]/50 bg-[#D4A373]/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#E6C39C] hover:bg-[#D4A373]/25 transition-colors backdrop-blur-sm"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {t.openAssistant}
            </Link>
            <Link
              href="/create"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#3A3A33] bg-[#1A1A17]/80 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F4F4F0] hover:border-[#C86D51] transition-colors backdrop-blur-sm"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              {t.createDish}
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2 border-b border-[#262621] pb-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A9A86]">
              {t.categoriesEyebrow}
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#F4F4F0]">
              {t.categoriesTitle}
            </h2>
          </div>
          <Link
            href="/explore"
            className="text-xs font-medium uppercase tracking-wider text-[#D4A373] hover:text-[#F4F4F0]"
          >
            {t.browseAll}
          </Link>
        </div>

        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-2.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/explore?category=${encodeURIComponent(cat.id)}`}
                className="rounded-full border border-[#2A2A25] bg-[#1A1A17] px-4 py-2 text-xs font-medium tracking-wide text-[#E6E6DE] transition hover:border-[#C86D51] hover:bg-[#C86D51]/15 hover:text-[#F4F4F0]"
              >
                {translateFoodText(cat.name, locale)}
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#30302A] bg-[#1A1A17] px-5 py-5 text-sm text-[#9E9E96]">
            {t.noCategories}
          </div>
        )}
      </section>

      {/* Recently Added */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2 border-b border-[#262621] pb-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C86D51]">
              {t.recentEyebrow}
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#F4F4F0]">
              {t.recentTitle}
            </h2>
          </div>
          <Link
            href="/explore"
            className="text-xs font-medium uppercase tracking-wider text-[#D4A373] hover:text-[#F4F4F0]"
          >
            {t.seeAll}
          </Link>
        </div>

        {recentlyAdded.length > 0 ? (
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {recentlyAdded.map((dish, idx) => (
              <DishCard key={dish.id} dish={dish} index={idx} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#30302A] bg-[#1A1A17] p-8 text-center text-sm text-[#9E9E96]">
            {t.noDishesYet}{" "}
            <Link href="/create" className="font-medium text-[#E5987E] underline">
              {t.createFirstDish}
            </Link>
          </div>
        )}
      </section>

      {/* Smart Assistant Feature Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#2A2A25] bg-[#1A1A17]">
        <img
          src={IMAGES.assistant}
          alt="Fresh cooking ingredients flat-lay on dark marble"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#121210]/95 via-[#121210]/75 to-[#121210]/30" />
        <div className="relative z-10 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8A9A86]">
              {t.assistantBannerEyebrow}
            </p>
            <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#F4F4F0]">
              {t.assistantBannerTitle}
            </h2>
            <p className="mt-1.5 text-sm text-[#C9C9BE]">
              {t.assistantBannerDesc}
            </p>
          </div>
          <Link
            href="/assistant"
            className="inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full bg-[#8A9A86] px-6 py-2.5 text-sm font-semibold text-[#121210] hover:bg-[#9fb09b] transition-colors"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t.launchAssistant}
          </Link>
        </div>
      </section>

      {/* Popular & Top Rated */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2 border-b border-[#262621] pb-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4A373]">
              {t.popularEyebrow}
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#F4F4F0]">
              {t.popularTitle}
            </h2>
          </div>
          <Link
            href="/explore?sort=rating"
            className="text-xs font-medium uppercase tracking-wider text-[#D4A373] hover:text-[#F4F4F0]"
          >
            {t.seeTopRated}
          </Link>
        </div>

        {popularDishes.length > 0 ? (
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {popularDishes.map((dish, idx) => (
              <DishCard key={dish.id} dish={dish} index={idx + 1} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#30302A] bg-[#1A1A17] p-8 text-center text-sm text-[#9E9E96]">
            {t.noRatingsYet}
          </div>
        )}
      </section>

      {/* Saved Recipes & My Recipes with editorial journal background */}
      <section className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-[#2A2A25] bg-[#1A1A17] p-5 sm:p-6">
          <img
            src={IMAGES.saved}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121210]/95 via-[#121210]/85 to-[#121210]/70" />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 font-editorial text-xl font-semibold text-[#F4F4F0]">
                <Bookmark className="h-4 w-4 text-[#D4A373]" aria-hidden="true" />
                {t.savedTitle}
              </h2>
              {user && (
                <Link href="/saved" className="text-xs font-medium uppercase tracking-wider text-[#D4A373] hover:text-[#F4F4F0]">
                  {t.viewAll}
                </Link>
              )}
            </div>

            {!user ? (
              <p className="text-sm text-[#C9C9BE]">
                <Link href="/login" className="font-medium text-[#E5987E] underline">
                  {navT.signIn}
                </Link>{" "}
                {t.signInToSave}
              </p>
            ) : savedRecipes.length > 0 ? (
              <ul className="divide-y divide-[#2A2A25]">
                {savedRecipes.map((item) => (
                  <li key={item.version_id}>
                    <Link
                      href={
                        item.recipe_versions?.dishes?.id
                          ? `/recipes/${item.recipe_versions.dishes.id}?version=${item.version_id}`
                          : "/saved"
                      }
                      className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-[#E5987E] transition-colors"
                    >
                      <span className="font-medium text-[#F4F4F0] truncate">
                        {translateFoodText(item.recipe_versions?.dishes?.title || "Saved dish", locale)}
                      </span>
                      <span className="text-xs text-[#9E9E96] shrink-0">
                        {translateFoodText(item.recipe_versions?.version_name, locale)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#9E9E96]">
                {t.noSavedYet}{" "}
                <Link href="/explore" className="text-[#E5987E] underline">
                  {t.exploreRecipes}
                </Link>
              </p>
            )}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#2A2A25] bg-[#1A1A17] p-5 sm:p-6">
          <img
            src={IMAGES.create}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121210]/95 via-[#121210]/85 to-[#121210]/70" />
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 font-editorial text-xl font-semibold text-[#F4F4F0]">
                <BookOpen className="h-4 w-4 text-[#C86D51]" aria-hidden="true" />
                {t.myRecipesTitle}
              </h2>
              {user && (
                <Link href="/create" className="text-xs font-medium uppercase tracking-wider text-[#E5987E] hover:text-[#F4F4F0]">
                  {t.newDish}
                </Link>
              )}
            </div>

            {!user ? (
              <p className="text-sm text-[#C9C9BE]">
                <Link href="/login" className="font-medium text-[#E5987E] underline">
                  {navT.signIn}
                </Link>{" "}
                {t.signInToPublish}
              </p>
            ) : myRecipes.length > 0 ? (
              <ul className="divide-y divide-[#2A2A25]">
                {myRecipes.map((dish) => {
                  const count = dish.recipe_versions?.length || 0;
                  return (
                    <li key={dish.id}>
                      <Link
                        href={`/recipes/${dish.id}`}
                        className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-[#E5987E] transition-colors"
                      >
                        <span className="font-medium text-[#F4F4F0] truncate">
                          {translateFoodText(dish.title, locale)}
                        </span>
                        <span className="text-xs text-[#9E9E96] shrink-0">
                          {count} {count === 1 ? t.version : t.versions}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-[#9E9E96]">
                {t.noMyRecipesYet}{" "}
                <Link href="/create" className="text-[#E5987E] underline">
                  {t.createYourFirst}
                </Link>
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
