import { createClient } from "@/lib/supabase/server";
import AddIngredientForm from "@/components/AddIngredientForm";
import SectionHero from "@/components/SectionHero";
import { EmptyState } from "@/components/States";
import { IMAGES } from "@/lib/images";
import { getLocale } from "@/lib/i18n";
import { translateFoodText, translateUnit } from "@/lib/amharicNames";

export const dynamic = "force-dynamic";

export default async function IngredientsPage() {
  const locale = await getLocale();
  const supabase = await createClient();
  const { data: ingredients } = await supabase
    .from("ingredients")
    .select("id, canonical_name, default_unit, allergen_tags, ingredient_aliases(alias)")
    .order("canonical_name", { ascending: true });

  return (
    <div className="space-y-6">
      <SectionHero
        image={IMAGES.ingredients}
        alt="Fresh produce on dark wooden board"
        eyebrow="Shared Pantry Catalog"
        accentColor="text-[#8A9A86]"
        title={locale === "am" ? "ግብዓቶች" : "Ingredients"}
        description="Structured ingredient database powering matching, serving scaling, unit conversions, and allergen alerts."
      />

      <AddIngredientForm existingIngredients={ingredients || []} />

      <div className="rounded-xl border border-[#D4A373]/30 bg-[#D4A373]/10 px-4 py-3 text-xs text-[#E6C39C]">
        Allergen disclaimer: allergen tags are community-maintained and may be incomplete.
      </div>

      {ingredients?.length ? (
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {ingredients.map((ing) => (
            <div key={ing.id} className="rounded-xl border border-[#2A2A25] bg-[#1A1A17] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#F4F4F0] truncate">
                  {translateFoodText(ing.canonical_name, locale)}
                </span>
                <span className="rounded-full bg-[#24241F] px-2.5 py-0.5 text-[11px] uppercase text-[#D4A373] shrink-0">
                  {translateUnit(ing.default_unit, locale)}
                </span>
              </div>
              {ing.ingredient_aliases?.length > 0 && (
                <p className="mt-1 text-xs text-[#9E9E96]">
                  Also: {ing.ingredient_aliases.map((a) => a.alias).join(", ")}
                </p>
              )}
              {ing.allergen_tags?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {ing.allergen_tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[11px] text-red-300"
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
