import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import RecipeCommunity from "@/components/RecipeCommunity";
import DishOwnerActions from "@/components/DishOwnerActions";
import { EmptyState } from "@/components/States";

export default async function RecipeDetailsPage({ params }) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: dish } = await supabase
    .from("dishes")
    .select(
      `
      id, title, description, author_id, created_at,
      profiles(display_name),
      categories(name),
      dish_ingredients(id, ingredient_id, amount, unit, is_optional, preparation, ingredients(canonical_name, allergen_tags)),
      recipe_versions(
        id, version_name, servings, prep_time_min, cook_time_min, difficulty,
        recipe_steps(id, step_number, instruction, duration_min, beginner_tip)
      )
    `
    )
    .eq("id", id)
    .is("deleted_at", null)
    .single();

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

  const version = dish.recipe_versions?.[0];
  const steps = (version?.recipe_steps || []).sort(
    (a, b) => a.step_number - b.step_number
  );

  const allergens = [
    ...new Set(
      (dish.dish_ingredients || []).flatMap(
        (di) => di.ingredients?.allergen_tags || []
      )
    ),
  ];

  let ratings = [];
  let comments = [];
  let isSaved = false;
  let isAdmin = false;
  let allIngredients = [];

  if (user) {
    const [{ data: me }, { data: ingList }] = await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase
        .from("ingredients")
        .select("id, canonical_name, default_unit")
        .order("canonical_name"),
    ]);
    isAdmin = me?.role === "super_admin";
    allIngredients = ingList || [];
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

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
          {dish.categories?.name && (
            <span className="rounded bg-orange-50 px-2 py-0.5 text-orange-700 font-medium">
              {dish.categories.name}
            </span>
          )}
          <span>By {dish.profiles?.display_name || "Deleted user"}</span>
          {version && (
            <>
              <span>· {version.version_name}</span>
              <span>· {version.difficulty}</span>
              <span>· {version.servings} servings</span>
              <span>
                · {version.prep_time_min + version.cook_time_min} min total
              </span>
            </>
          )}
        </div>
        <h1 className="mt-2 text-3xl font-bold text-stone-900">{dish.title}</h1>
        {dish.description && (
          <p className="mt-2 text-stone-600">{dish.description}</p>
        )}

        {allergens.length > 0 && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <strong>Allergens:</strong> {allergens.join(", ")} (tags may be incomplete).
          </div>
        )}

        <div className="mt-5">
          <DishOwnerActions
            dish={dish}
            dishIngredients={dish.dish_ingredients || []}
            allIngredients={allIngredients}
            canEdit={isAdmin || (user && dish.author_id === user.id)}
            isSignedIn={Boolean(user)}
          />
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-3">
        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-stone-900">Ingredients</h2>
          <ul className="mt-3 space-y-2 text-sm text-stone-700">
            {(dish.dish_ingredients || []).map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.ingredients?.canonical_name}
                  {item.is_optional && (
                    <span className="ml-1 text-xs text-stone-400">(optional)</span>
                  )}
                </span>
                <span className="font-medium text-stone-900">
                  {item.amount ? `${item.amount} ${item.unit}` : item.unit}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-2 rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-stone-900">Instructions</h2>
          <ol className="mt-3 space-y-4">
            {steps.map((step) => (
              <li key={step.id} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                  {step.step_number}
                </span>
                <div>
                  <p className="text-sm text-stone-800">{step.instruction}</p>
                  {step.beginner_tip && (
                    <p className="mt-1 text-xs text-stone-500">
                      Tip: {step.beginner_tip}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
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
