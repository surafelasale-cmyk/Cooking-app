import { createClient } from "@/lib/supabase/server";
import AddIngredientForm from "@/components/AddIngredientForm";
import { EmptyState } from "@/components/States";

export default async function IngredientsPage() {
  const supabase = await createClient();
  const { data: ingredients } = await supabase
    .from("ingredients")
    .select("id, canonical_name, default_unit, allergen_tags, ingredient_aliases(alias)")
    .order("canonical_name", { ascending: true });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Ingredients</h1>
        <p className="mt-1 text-sm text-stone-600">
          Shared ingredient database used for matching, scaling, and unit conversions.
        </p>
      </div>

      <AddIngredientForm existingIngredients={ingredients || []} />

      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
        Allergen disclaimer: allergen tags are community-maintained and may be incomplete.
      </div>

      {ingredients?.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ingredients.map((ing) => (
            <div key={ing.id} className="rounded-xl border border-stone-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-900">{ing.canonical_name}</span>
                <span className="rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                  {ing.default_unit}
                </span>
              </div>
              {ing.ingredient_aliases?.length > 0 && (
                <p className="mt-1 text-xs text-stone-500">
                  Also: {ing.ingredient_aliases.map((a) => a.alias).join(", ")}
                </p>
              )}
              {ing.allergen_tags?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {ing.allergen_tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No ingredients yet"
          description="Add your first ingredient above to start building recipes."
        />
      )}
    </div>
  );
}
