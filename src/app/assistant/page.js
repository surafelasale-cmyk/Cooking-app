import { createClient } from "@/lib/supabase/server";
import CookingAssistantClient from "@/components/CookingAssistantClient";

export default async function AssistantPage() {
  const supabase = await createClient();
  const { data: dishes } = await supabase
    .from("dishes")
    .select(
      `
      id, title,
      dish_ingredients(amount, unit, is_optional, scaling_rule, min_amount, ingredients(canonical_name)),
      recipe_versions(id, version_name, servings, cook_time_min, difficulty)
    `
    )
    .is("deleted_at", null)
    .limit(50);

  const recipes = (dishes || [])
    .filter((d) => d.recipe_versions?.length > 0)
    .map((d) => {
      const v = d.recipe_versions[0];
      return {
        id: d.id,
        title: d.title,
        versionId: v.id,
        versionName: v.version_name,
        servings: v.servings,
        cookTimeMin: v.cook_time_min,
        difficulty: v.difficulty,
        ingredients: (d.dish_ingredients || []).map((di) => ({
          name: di.ingredients?.canonical_name || "",
          amount: di.amount,
          unit: di.unit,
          isOptional: di.is_optional,
          scalingRule: di.scaling_rule,
          minAmount: di.min_amount,
        })),
      };
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Cooking Assistant</h1>
        <p className="mt-1 text-sm text-stone-600">
          Match recipes from ingredients you have, or pick a dish to scale servings and check quantities.
        </p>
      </div>
      <CookingAssistantClient recipes={recipes} />
    </div>
  );
}
