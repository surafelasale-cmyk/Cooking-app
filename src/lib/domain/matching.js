/**
 * Pure JavaScript ingredient matching engine (no React, no Supabase).
 * Supports:
 * - Singular/plural & partial normalization ("egg" matches "eggs", "tomato" matches "tomatoes")
 * - Ingredient aliases ("scallion" matches "spring onion")
 * - Substitutions (suggested first, counted only after user accepts)
 * - Basics toggle (water, salt, pepper, oil)
 * - Exact / Almost (1–2 missing) / Unlockable (3+ or closest partial) groups
 * - Optional ingredients never penalize match %
 */

const BASIC_PANTRY_NAMES = new Set([
  "water",
  "salt",
  "pepper",
  "black pepper",
  "sea salt",
]);

/**
 * Normalize text and reduce simple English plurals so "eggs" == "egg",
 * "tomatoes" == "tomato", "berries" == "berry".
 */
export function normalizeIngredientName(name) {
  let s = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ");

  if (!s) return "";

  const words = s.split(" ").map((w) => {
    if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
    if (w.length > 4 && w.endsWith("es") && /(ch|sh|x|s|o)es$/.test(w)) {
      return w.slice(0, -2);
    }
    if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) {
      return w.slice(0, -1);
    }
    return w;
  });

  return words.join(" ");
}

/**
 * Check if a user-owned ingredient map satisfies a recipe ingredient
 * (via exact normalized match, alias, or safe substring match like "olive oil" / "oil").
 */
function findOwnedMatch(ing, availableMap) {
  const candidates = [ing.name, ...(ing.aliases || [])]
    .map(normalizeIngredientName)
    .filter(Boolean);

  for (const key of candidates) {
    if (availableMap.has(key)) {
      return availableMap.get(key);
    }
  }

  // Soft match: allow a single generic word the user owns (e.g. "onion") to match
  // a more specific recipe ingredient (e.g. "red onion"), but NOT the reverse
  // (so a substitute like "flax egg" never auto-satisfies "egg" before acceptance).
  for (const [ownedKey, ownedVal] of availableMap.entries()) {
    if (ownedKey.length < 3 || ownedKey.includes(" ")) continue;
    for (const key of candidates) {
      if (key.includes(" ") && key.split(" ").includes(ownedKey)) {
        return ownedVal;
      }
    }
  }

  return null;
}

/**
 * Match a list of user-provided ingredients against recipes.
 */
export function matchRecipesByIngredients(
  availableList = [],
  recipes = [],
  options = {}
) {
  const { includeBasics = false, acceptedSwaps = {} } = options;

  const availableMap = new Map();
  for (const item of availableList) {
    const key = normalizeIngredientName(item.name);
    if (!key) continue;
    availableMap.set(key, {
      originalName: item.name,
      amount: item.amount ?? null,
      amountType: item.amountType || (item.amount != null ? "exact" : "boolean"),
    });
  }

  const exactMatches = [];
  const almostMatches = [];
  const unlockableMatches = [];

  for (const recipe of recipes) {
    const required = (recipe.ingredients || []).filter((i) => !i.isOptional);
    const optional = (recipe.ingredients || []).filter((i) => i.isOptional);
    const acceptedForRecipe = new Set(
      (acceptedSwaps[recipe.versionId] || []).map(normalizeIngredientName)
    );

    const available = [];
    const missing = [];
    const warnings = [];
    const suggestedSwaps = [];

    for (const ing of required) {
      const normKey = normalizeIngredientName(ing.name);
      const isBasic = includeBasics && BASIC_PANTRY_NAMES.has(normKey);
      const owned = findOwnedMatch(ing, availableMap);

      if (owned) {
        if (
          owned.amountType === "exact" &&
          ing.amount != null &&
          owned.amount != null &&
          Number(owned.amount) < Number(ing.amount)
        ) {
          missing.push({
            name: ing.name,
            reason: "not_enough",
            needed: ing.amount,
            have: owned.amount,
            unit: ing.unit,
          });
          warnings.push(
            `Not enough ${ing.name} (need ${ing.amount} ${ing.unit || ""}, have ${owned.amount}).`
          );
        } else {
          if (
            (owned.amountType === "unknown" || owned.amountType === "boolean") &&
            ing.amount != null
          ) {
            warnings.push(
              `Check quantity for ${ing.name} (recipe needs ${ing.amount} ${ing.unit || ""}).`
            );
          }
          available.push({ name: ing.name, via: "direct" });
        }
        continue;
      }

      if (isBasic) {
        available.push({ name: ing.name, via: "basics" });
        continue;
      }

      // Check swaps (only counts after user explicitly accepts)
      const swaps = (ing.swaps || []).map((s) => String(s).trim()).filter(Boolean);
      const acceptedSwap = swaps.find(
        (s) =>
          availableMap.has(normalizeIngredientName(s)) &&
          acceptedForRecipe.has(normalizeIngredientName(s))
      );

      if (acceptedSwap) {
        available.push({ name: ing.name, via: "swap", swapWith: acceptedSwap });
      } else {
        const availableSwap = swaps.find((s) =>
          availableMap.has(normalizeIngredientName(s))
        );
        if (availableSwap) {
          suggestedSwaps.push({ missing: ing.name, swapWith: availableSwap });
        }
        missing.push({
          name: ing.name,
          reason: "missing",
          needed: ing.amount,
          unit: ing.unit,
        });
      }
    }

    const totalRequired = required.length;
    const matchPercent =
      totalRequired === 0
        ? 100
        : Math.round((available.length / totalRequired) * 100);

    const result = {
      ...recipe,
      matchPercent,
      available,
      missing,
      optional,
      suggestedSwaps,
      warnings,
      totalRequired,
    };

    if (missing.length === 0 && totalRequired > 0) {
      exactMatches.push(result);
    } else if (missing.length <= 2) {
      almostMatches.push(result);
    } else if (available.length > 0 || missing.length === 3) {
      // Show unlockable recipes that share at least 1 ingredient you have (or only miss 3)
      unlockableMatches.push(result);
    }
  }

  exactMatches.sort((a, b) => b.matchPercent - a.matchPercent);
  almostMatches.sort(
    (a, b) => b.matchPercent - a.matchPercent || a.missing.length - b.missing.length
  );
  unlockableMatches.sort(
    (a, b) => b.matchPercent - a.matchPercent || a.missing.length - b.missing.length
  );

  // Suggest top 3 single ingredients that unlock the most Almost/Unlockable dishes
  const unlockCounts = new Map();
  for (const r of [...almostMatches, ...unlockableMatches]) {
    if (r.missing.length <= 2) {
      for (const m of r.missing) {
        const k = normalizeIngredientName(m.name);
        if (!k) continue;
        const entry = unlockCounts.get(k) || { name: m.name, count: 0 };
        entry.count += 1;
        unlockCounts.set(k, entry);
      }
    }
  }
  const topUnlockItems = [...unlockCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    exactMatches,
    almostMatches,
    unlockableMatches,
    topUnlockItems,
  };
}
