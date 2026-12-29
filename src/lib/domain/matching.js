/**
 * Pure JavaScript ingredient matching engine (no React, no Supabase).
 * Implements Milestone 7 deterministic matching rules.
 */

const BASIC_PANTRY_NAMES = new Set(["water", "salt", "pepper", "black pepper"]);

/**
 * Normalize an ingredient name for matching.
 */
function normalize(name) {
  return String(name || "").trim().toLowerCase();
}

/**
 * Match a list of user-provided ingredients against recipes.
 *
 * @param {Array<{name: string, amount?: number|null, amountType?: "exact"|"approx"|"unknown"|"boolean"}>} availableList
 * @param {Array<{id: string, title: string, versionId: string, versionName: string, difficulty: string, cookTimeMin: number, ingredients: Array<{name: string, amount?: number|null, unit?: string, isOptional?: boolean, swaps?: string[]}>}>} recipes
 * @param {{ includeBasics?: boolean, acceptedSwaps?: Record<string, string[]> }} options
 */
export function matchRecipesByIngredients(
  availableList = [],
  recipes = [],
  options = {}
) {
  const { includeBasics = false, acceptedSwaps = {} } = options;

  const availableMap = new Map();
  for (const item of availableList) {
    const key = normalize(item.name);
    if (!key) continue;
    availableMap.set(key, {
      amount: item.amount ?? null,
      amountType: item.amountType || (item.amount != null ? "exact" : "boolean"),
    });
  }

  const exactMatches = [];
  const almostMatches = [];
  const unlockableMatches = [];

  for (const recipe of recipes) {
    const required = recipe.ingredients.filter((i) => !i.isOptional);
    const optional = recipe.ingredients.filter((i) => i.isOptional);
    const acceptedForRecipe = new Set(
      (acceptedSwaps[recipe.versionId] || []).map(normalize)
    );

    const available = [];
    const missing = [];
    const warnings = [];
    const suggestedSwaps = [];

    for (const ing of required) {
      const key = normalize(ing.name);
      const isBasic = includeBasics && BASIC_PANTRY_NAMES.has(key);
      const owned = availableMap.get(key);

      if (isBasic) {
        available.push({ name: ing.name, via: "basics" });
        continue;
      }

      if (owned) {
        if (
          owned.amountType === "exact" &&
          ing.amount != null &&
          owned.amount != null &&
          Number(owned.amount) < Number(ing.amount)
        ) {
          missing.push({ name: ing.name, reason: "not_enough", needed: ing.amount, have: owned.amount, unit: ing.unit });
          warnings.push(`Not enough ${ing.name} (need ${ing.amount} ${ing.unit || ""}, have ${owned.amount}).`);
        } else {
          if (
            (owned.amountType === "unknown" || owned.amountType === "boolean") &&
            ing.amount != null
          ) {
            warnings.push(`Check quantity for ${ing.name} (recipe needs ${ing.amount} ${ing.unit || ""}).`);
          }
          available.push({ name: ing.name, via: "direct" });
        }
        continue;
      }

      // Check swaps (only counts if user explicitly accepted it)
      const swaps = (ing.swaps || []).map((s) => s.trim()).filter(Boolean);
      const acceptedSwap = swaps.find(
        (s) => availableMap.has(normalize(s)) && acceptedForRecipe.has(normalize(s))
      );

      if (acceptedSwap) {
        available.push({ name: ing.name, via: "swap", swapWith: acceptedSwap });
      } else {
        const availableSwap = swaps.find((s) => availableMap.has(normalize(s)));
        if (availableSwap) {
          suggestedSwaps.push({ missing: ing.name, swapWith: availableSwap });
        }
        missing.push({ name: ing.name, reason: "missing", needed: ing.amount, unit: ing.unit });
      }
    }

    const totalRequired = required.length || 1;
    const matchPercent = Math.round((available.length / totalRequired) * 100);

    const result = {
      ...recipe,
      matchPercent,
      available,
      missing,
      optional,
      suggestedSwaps,
      warnings,
    };

    if (missing.length === 0) {
      exactMatches.push(result);
    } else if (missing.length <= 2) {
      almostMatches.push(result);
    } else if (missing.length === 3) {
      unlockableMatches.push(result);
    }
  }

  exactMatches.sort((a, b) => b.matchPercent - a.matchPercent);
  almostMatches.sort((a, b) => b.matchPercent - a.matchPercent);

  return {
    exactMatches,
    almostMatches,
    unlockableMatches,
  };
}
