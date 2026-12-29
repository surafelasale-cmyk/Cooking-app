import Link from "next/link";
import { Play, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import RecipeCommunity from "@/components/RecipeCommunity";
import DishOwnerActions from "@/components/DishOwnerActions";
import { EmptyState } from "@/components/States";
import { getDishCoverImage } from "@/lib/images";
import { getYouTubeEmbedUrl, getYouTubeWatchUrl } from "@/lib/youtube";
import { getLocale } from "@/lib/i18n";
import {
  translateFoodText,
  translateUnit,
  translateDifficulty,
} from "@/lib/amharicNames";

export const dynamic = "force-dynamic";

export default async function RecipeDetailsPage({ params, searchParams }) {
  const locale = await getLocale();
  const { id } = await params;
  const sp = await searchParams;
  const requestedVersionId = sp?.version || null;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let { data: dish, error: dishErr } = await supabase
    .from("dishes")
    .select(
      `
      id, title, description, category_id, youtube_url, author_id, created_at,
      profiles(display_name),
      categories(name),
      dish_ingredients(id, ingredient_id, amount, unit, is_optional, preparation, ingredients(canonical_name, allergen_tags)),
      recipe_versions(
        id, version_name, servings, prep_time_min, cook_time_min, difficulty, uses_shared_ingredients, created_at,
        recipe_steps(id, step_number, instruction, duration_min, beginner_tip),
        version_ingredient_changes(id, ingredient_id, change_type, amount, unit, is_optional, preparation, ingredients(canonical_name, allergen_tags))
      )
    `
    )
    .eq("id", id)
    .is("deleted_at", null)
    .single();

  // Graceful fallback if 0003_add_youtube_url.sql has not been run yet in Supabase
  if (dishErr && String(dishErr.message || "").includes("youtube_url")) {
    const retry = await supabase
      .from("dishes")
      .select(
        `
        id, title, description, category_id, author_id, created_at,
        profiles(display_name),
        categories(name),
        dish_ingredients(id, ingredient_id, amount, unit, is_optional, preparation, ingredients(canonical_name, allergen_tags)),
        recipe_versions(
          id, version_name, servings, prep_time_min, cook_time_min, difficulty, uses_shared_ingredients, created_at,
          recipe_steps(id, step_number, instruction, duration_min, beginner_tip),
          version_ingredient_changes(id, ingredient_id, change_type, amount, unit, is_optional, preparation, ingredients(canonical_name, allergen_tags))
        )
      `
      )
      .eq("id", id)
      .is("deleted_at", null)
      .single();
    dish = retry.data;
  }

  if (!dish) {
    return (
      <EmptyState
        title="Recipe not found"
        description="This dish may have been deleted or does not exist."
        action={
          <Link href="/explore" className="text-orange-600 underline">
            Back to Explore
          </Link>
        }
      />
    );
  }

  const versions = (dish.recipe_versions || []).sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );
  const version =
    versions.find((v) => v.id === requestedVersionId) || versions[0] || null;

  // Compute effective ingredients = shared dish_ingredients + version_ingredient_changes
  const baseIngredients = dish.dish_ingredients || [];
  const changes = version?.version_ingredient_changes || [];
  const removedIds = new Set(
    changes.filter((c) => c.change_type === "remove").map((c) => c.ingredient_id)
  );
  const overrides = new Map(
    changes
      .filter((c) => c.change_type === "override")
      .map((c) => [c.ingredient_id, c])
  );
  const added = changes.filter((c) => c.change_type === "add");

  const effectiveIngredients = [
    ...(version && version.uses_shared_ingredients === false
      ? []
      : baseIngredients
          .filter((item) => !removedIds.has(item.ingredient_id))
          .map((item) => overrides.get(item.ingredient_id) || item)),
    ...added,
  ];

  const steps = (version?.recipe_steps || []).sort(
    (a, b) => a.step_number - b.step_number
  );

  const allergens = [
    ...new Set(
      effectiveIngredients.flatMap(
        (di) => di.ingredients?.allergen_tags || []
      )
    ),
  ];

  let ratings = [];
  let comments = [];
  let isSaved = false;
  let isAdmin = false;
  let allIngredients = [];
  let categories = [];

  if (user) {
    const [{ data: me }, { data: ingList }, { data: catList }] = await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase
        .from("ingredients")
        .select("id, canonical_name, default_unit")
        .order("canonical_name"),
      supabase.from("categories").select("id, name").order("name"),
    ]);
    isAdmin = me?.role === "super_admin";
    allIngredients = ingList || [];
    categories = catList || [];
  }

  if (version) {
    const [rRes, cRes] = await Promise.all([
      supabase
        .from("ratings")
        .select("stars, user_id, profiles(display_name)")
        .eq("version_id", version.id),
      supabase
        .from("comments")
        .select("id, body, user_id, created_at, profiles(display_name)")
        .eq("version_id", version.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
    ]);
    ratings = rRes.data || [];
    comments = cRes.data || [];

    if (user) {
      const { data: savedRow } = await supabase
        .from("saved_recipes")
        .select("version_id")
        .eq("user_id", user.id)
        .eq("version_id", version.id)
        .maybeSingle();
      isSaved = Boolean(savedRow);
    }
  }

  const youtubeEmbed = getYouTubeEmbedUrl(dish.youtube_url);
  const youtubeWatch = getYouTubeWatchUrl(dish.youtube_url);

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-[#2A2A25] bg-[#1A1A17]">
        <img
          src={getDishCoverImage(dish.title, dish.categories?.name)}
          alt={dish.title}
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121210] via-[#121210]/85 to-[#121210]/60" />
        <div className="relative z-10 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
          {dish.categories?.name && (
            <span className="rounded bg-orange-50 px-2 py-0.5 text-orange-700 font-medium">
              {translateFoodText(dish.categories.name, locale)}
            </span>
          )}
          <span>By {dish.profiles?.display_name || "Deleted user"}</span>
          {version && (
            <>
              <span>· {translateFoodText(version.version_name, locale)}</span>
              <span className="capitalize">· {translateDifficulty(version.difficulty, locale)}</span>
              <span>· {version.servings} {locale === "am" ? "ሰው" : "servings"}</span>
              <span>
                · {(version.prep_time_min || 0) + (version.cook_time_min || 0)} min total
              </span>
            </>
          )}
        </div>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 break-words">
              {translateFoodText(dish.title, locale)}
            </h1>
            {dish.description && (
              <p className="mt-2 text-sm sm:text-base text-stone-600">{dish.description}</p>
            )}
          </div>
          {version && (
            <Link
              href={`/cook/${dish.id}?version=${version.id}`}
              className="inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Start cooking
            </Link>
          )}
        </div>

        {/* Version switcher tabs */}
        {versions.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
            <span className="text-xs font-medium text-stone-500">Versions:</span>
            {versions.map((v) => {
              const active = version?.id === v.id;
              return (
                <Link
                  key={v.id}
                  href={`/recipes/${dish.id}?version=${v.id}`}
                  aria-current={active ? "true" : undefined}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-orange-600 text-white"
                      : "border border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {translateFoodText(v.version_name, locale)}
                </Link>
              );
            })}
          </div>
        )}

        {allergens.length > 0 && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <strong>Allergens:</strong> {allergens.join(", ")} (tags may be incomplete).
          </div>
        )}

        <div className="mt-5">
          <DishOwnerActions
            dish={dish}
            dishIngredients={baseIngredients}
            allIngredients={allIngredients}
            categories={categories}
            canEdit={isAdmin || (user && dish.author_id === user.id)}
            isSignedIn={Boolean(user)}
          />
        </div>
        </div>
      </section>

      {youtubeEmbed && youtubeWatch && (
        <section className="overflow-hidden rounded-2xl border border-[#2A2A25] bg-[#1A1A17] p-4 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-xl font-semibold text-[#F4F4F0]">
              Video tutorial
            </h2>
            <a
              href={youtubeWatch}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A373]/40 bg-[#D4A373]/15 px-3.5 py-1.5 text-xs font-semibold text-[#E6C39C] hover:bg-[#D4A373]/25 transition-colors"
            >
              Open on YouTube
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#2A2A25] bg-black">
            <iframe
              src={youtubeEmbed}
              title={`${dish.title} YouTube video`}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-3">
        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-stone-900">
            {locale === "am" ? "ግብዓቶች" : "Ingredients"}
          </h2>
          {effectiveIngredients.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm text-stone-700">
              {effectiveIngredients.map((item) => (
                <li key={item.id} className="flex justify-between gap-2">
                  <span className="min-w-0 break-words">
                    {translateFoodText(item.ingredients?.canonical_name, locale)}
                    {item.is_optional && (
                      <span className="ml-1 text-xs text-stone-400">
                        ({locale === "am" ? "አማራጭ" : "optional"})
                      </span>
                    )}
                  </span>
                  <span className="font-medium text-stone-900 shrink-0">
                    {item.amount
                      ? `${item.amount} ${translateUnit(item.unit || "", locale)}`
                      : translateUnit(item.unit || "", locale)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-stone-500">No ingredients listed for this version.</p>
          )}
        </section>

        <section className="lg:col-span-2 rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-stone-900">
            {locale === "am" ? "አዘገጃጀት" : "Instructions"}
          </h2>
          {steps.length > 0 ? (
            <ol className="mt-3 space-y-4">
              {steps.map((step) => (
                <li key={step.id} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                    {step.step_number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-stone-800 break-words">{step.instruction}</p>
                    {step.beginner_tip && (
                      <p className="mt-1 text-xs text-stone-500">
                        Tip: {step.beginner_tip}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-stone-500">No steps listed for this version.</p>
          )}
        </section>
      </div>

      {version && (
        <RecipeCommunity
          versionId={version.id}
          dishId={dish.id}
          dishTitle={dish.title}
          initialSaved={isSaved}
          ratings={ratings}
          comments={comments}
          isSignedIn={Boolean(user)}
          currentUserId={user?.id || null}
          isAdmin={isAdmin}
        />
      )}
    </div>
  );
}
