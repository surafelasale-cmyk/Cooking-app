import { createClient } from "@/lib/supabase/server";
import CookingAssistantClient from "@/components/CookingAssistantClient";
import SectionHero from "@/components/SectionHero";
import { IMAGES } from "@/lib/images";
import { getLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const locale = await getLocale();
  const supabase = await createClient();

  const [dishesRes, ingredientsRes, subsRes] = await Promise.all([
    supabase
      .from("dishes")
      .select(
        `
        id, title, categories(name),
        dish_ingredients(
          ingredient_id, amount, unit, is_optional, scaling_rule, min_amount,
          ingredients(id, canonical_name, avg_piece_weight_g, allergen_tags, ingredient_aliases(alias))
        ),
        recipe_versions(
          id, version_name, servings, cook_time_min, difficulty, uses_shared_ingredients, deleted_at,
          version_ingredient_changes(
            ingredient_id, change_type, amount, unit, is_optional, scaling_rule, min_amount,
            ingredients(id, canonical_name, avg_piece_weight_g, allergen_tags, ingredient_aliases(alias))
          )
        )
      `
      )
      .is("deleted_at", null)
      .limit(100),
    supabase
      .from("ingredients")
      .select("id, canonical_name, default_unit, density_g_per_ml, avg_piece_weight_g")
      .order("canonical_name"),
    supabase
      .from("substitutions")
      .select("ingredient_id, substitute:ingredients!substitutions_substitute_id_fkey(canonical_name)"),
  ]);

  // Build map: ingredient_id -> [swap names]
  const swapsByIngId = new Map();
  for (const row of subsRes.data || []) {
    const swapName = row.substitute?.canonical_name;
    if (!swapName) continue;
    const list = swapsByIngId.get(row.ingredient_id) || [];
    list.push(swapName);
    swapsByIngId.set(row.ingredient_id, list);
  }

  // Expand every active version of every dish using shared + version overrides
  const recipes = [];
  for (const d of dishesRes.data || []) {
    const activeVersions = (d.recipe_versions || []).filter((v) => !v.deleted_at);
    const baseIngs = d.dish_ingredients || [];

    for (const v of activeVersions) {
      const changes = v.version_ingredient_changes || [];
      const removedIds = new Set(
        changes.filter((c) => c.change_type === "remove").map((c) => c.ingredient_id)
      );
      const overrides = new Map(
        changes
          .filter((c) => c.change_type === "override")
          .map((c) => [c.ingredient_id, c])
      );
      const added = changes.filter((c) => c.change_type === "add");

      const effective = [
        ...(v.uses_shared_ingredients === false
          ? []
          : baseIngs
              .filter((item) => !removedIds.has(item.ingredient_id))
              .map((item) => overrides.get(item.ingredient_id) || item)),
        ...added,
      ];

      recipes.push({
        id: d.id,
        title: d.title,
        categoryName: d.categories?.name || "",
        versionId: v.id,
        versionName: v.version_name,
        servings: Number(v.servings) || 4,
        cookTimeMin: Number(v.cook_time_min) || 0,
        difficulty: v.difficulty,
        ingredients: effective.map((di) => ({
          id: di.ingredient_id,
          name: di.ingredients?.canonical_name || "",
          aliases: (di.ingredients?.ingredient_aliases || []).map((a) => a.alias),
          allergens: di.ingredients?.allergen_tags || [],
          swaps: swapsByIngId.get(di.ingredient_id) || [],
          amount: di.amount,
          unit: di.unit,
          avgPieceWeightG: di.ingredients?.avg_piece_weight_g ?? null,
          isOptional: di.is_optional,
          scalingRule: di.scaling_rule,
          minAmount: di.min_amount,
        })),
      });
    }
  }

  return (
    <div className="space-y-6">
      <SectionHero
        image={IMAGES.assistant}
        alt="Fresh rustic ingredients on dark background"
        eyebrow={locale === "am" ? "የግብዓት አጋዥ" : "Smart Pantry Engine"}
        accentColor="text-[#8A9A86]"
        title={locale === "am" ? "ምን ልሥራ?" : "Cooking Assistant"}
        description={
          locale === "am"
            ? "እጅህ ላይ ያለውን ግብዓት ምረጥ፤ የሚሰሩ ምግቦችን እና ትክክለኛ መጠኑን እናሳይሃለን።"
            : "Pick or type the ingredients you have (plurals & aliases work automatically), accept smart swaps, or scale any dish with friendly fractions."
        }
      />
      <CookingAssistantClient
        recipes={recipes}
        allIngredients={ingredientsRes.data || []}
        locale={locale}
      />
    </div>
  );
}
