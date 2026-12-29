/**
 * Smart Pure JavaScript serving & cooking time scaler (no React, no Supabase).
 * Implements Milestone 8 scaling rules with:
 * - Culinary fraction formatting (1/4, 1/3, 1/2, 2/3, 3/4, 1 1/2)
 * - Automatic whole-unit detection for eggs, cloves, buns, patties, slices, pieces
 * - Automatic smart unit promotion (1500 g -> 1.5 kg, 0.5 kg -> 500 g, 3 tsp -> 1 tbsp)
 * - Seasoning / spice non-linear warning on large multipliers
 * - Sub-linear cooking time estimate with equipment disclaimer
 */

const WHOLE_UNIT_NAMES = /(egg|clove|bun|patty|slice|onion|garlic|lemon|lime|banana|apple|avocado|piece)/i;
const SEASONING_NAMES = /(salt|pepper|chili|cayenne|spice|cinnamon|nutmeg|vanilla|yeast|baking powder|baking soda)/i;

const FRACTION_STEPS = [
  { val: 0, glyph: "" },
  { val: 0.125, glyph: "⅛" },
  { val: 0.25, glyph: "¼" },
  { val: 1 / 3, glyph: "⅓" },
  { val: 0.5, glyph: "½" },
  { val: 2 / 3, glyph: "⅔" },
  { val: 0.75, glyph: "¾" },
  { val: 1, glyph: "1" },
];

/**
 * Format a numeric amount into a friendly kitchen string (e.g. 1.5 -> "1 ½", 0.25 -> "¼").
 */
export function formatKitchenAmount(value, unit = "") {
  if (value == null || Number.isNaN(Number(value))) return "";
  const num = Number(value);
  const u = String(unit || "").toLowerCase();

  // Grams and milliliters look cleanest as rounded decimals/integers
  if (u === "g" || u === "ml") {
    if (num >= 10) return String(Math.round(num));
    return String(Math.round(num * 10) / 10);
  }

  if (u === "kg" || u === "l") {
    return String(Math.round(num * 100) / 100);
  }

  // Spoons, cups, pieces: snap to friendly fractions
  const whole = Math.floor(num);
  const frac = num - whole;
  if (frac < 0.06) return String(whole || (num > 0 ? "⅛" : 0));

  let closest = FRACTION_STEPS[0];
  let bestDiff = Infinity;
  for (const step of FRACTION_STEPS) {
    const diff = Math.abs(frac - step.val);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = step;
    }
  }

  if (closest.val === 1) return String(whole + 1);
  if (closest.val === 0) return String(whole);
  return whole > 0 ? `${whole} ${closest.glyph}` : closest.glyph;
}

/**
 * Promote/demote units when scaled values cross sensible kitchen thresholds.
 */
export function smartNormalizeUnit(amount, unit = "") {
  if (amount == null || Number.isNaN(Number(amount))) {
    return { amount, unit, promoted: false };
  }
  const u = String(unit || "").trim().toLowerCase();
  const val = Number(amount);

  if (u === "g" && val >= 1000) {
    return { amount: Math.round((val / 1000) * 100) / 100, unit: "kg", promoted: true };
  }
  if (u === "kg" && val < 1 && val > 0) {
    return { amount: Math.round(val * 1000), unit: "g", promoted: true };
  }
  if (u === "ml" && val >= 1000) {
    return { amount: Math.round((val / 1000) * 100) / 100, unit: "L", promoted: true };
  }
  if (u === "l" && val < 1 && val > 0) {
    return { amount: Math.round(val * 1000), unit: "ml", promoted: true };
  }
  if (u === "tsp" && val >= 3 && val % 3 === 0) {
    return { amount: val / 3, unit: "tbsp", promoted: true };
  }
  if (u === "tbsp" && val >= 4 && val % 4 === 0) {
    return { amount: val / 16, unit: "cup", promoted: true };
  }

  return { amount: val, unit, promoted: false };
}

/**
 * Scale an ingredient list from baseServings to targetServings.
 * Respects scalingRule: proportional, whole_units, min_amount, optional, custom.
 */
export function scaleIngredients(ingredients = [], baseServings = 4, targetServings = 4) {
  if (!baseServings || baseServings <= 0 || !targetServings || targetServings <= 0) {
    return ingredients;
  }

  const ratio = targetServings / baseServings;

  return ingredients.map((ing) => {
    if (ing.amount == null || Number.isNaN(Number(ing.amount))) {
      return {
        ...ing,
        scaledAmount: null,
        displayAmount: ing.unit || "",
        displayUnit: "",
        calculation: "to taste / no set amount",
        warning: null,
        promotedFrom: null,
      };
    }

    const baseAmount = Number(ing.amount);
    const explicitRule = ing.scalingRule || "proportional";
    const looksWhole =
      explicitRule === "whole_units" ||
      (String(ing.unit || "").toLowerCase() === "piece" &&
        WHOLE_UNIT_NAMES.test(ing.name || ""));
    const isSeasoning = SEASONING_NAMES.test(ing.name || "");

    let scaledAmount = baseAmount * ratio;
    let calculation = `${baseAmount} × (${targetServings}/${baseServings})`;
    let warning =
      ing.unit && /\d/.test(String(ing.unit))
        ? `Invalid saved unit "${ing.unit}" — edit this dish to change it to g, tsp, cup, etc.`
        : null;
    let gramEquivalent = null;

    // Smart egg / piece gram equivalent (defaults to 50 g per medium egg if not specified)
    const unitLower = String(ing.unit || "").trim().toLowerCase();
    const isEgg = /\beggs?\b/i.test(ing.name || "");
    const isAlreadyWeightOrVol = /^(g|kg|ml|l|oz|lb|cup|tbsp|tsp)$/.test(unitLower);
    const pieceWeightG =
      ing.avgPieceWeightG != null
        ? Number(ing.avgPieceWeightG)
        : isEgg && !isAlreadyWeightOrVol
        ? 50
        : null;

    if (looksWhole || (isEgg && pieceWeightG)) {
      const exactScaled = scaledAmount;
      const rounded = Math.max(1, Math.round(exactScaled));
      if (pieceWeightG) {
        gramEquivalent = Math.round(exactScaled * pieceWeightG);
      }
      if (Math.abs(rounded - exactScaled) > 0.15) {
        warning = gramEquivalent
          ? `Exact weight: ≈ ${gramEquivalent} g${isEgg ? " beaten egg" : ""} (or ${rounded} whole).`
          : `Smart rounded ${exactScaled.toFixed(2)} → ${rounded} whole unit(s).`;
      } else if (gramEquivalent) {
        warning = `${rounded} whole${isEgg ? " egg(s)" : ""} (50 g/egg).`;
      }
      scaledAmount = rounded;
      calculation += " → whole / g";
    } else if (explicitRule === "min_amount" && ing.minAmount != null) {
      if (scaledAmount < Number(ing.minAmount)) {
        scaledAmount = Number(ing.minAmount);
        warning = `Kept at minimum amount (${ing.minAmount} ${ing.unit || ""}).`;
      }
      calculation += ` → min ${ing.minAmount}`;
    } else {
      scaledAmount = Math.round(scaledAmount * 100) / 100;
    }

    // Gentle seasoning scaling reminder for big batches
    if (isSeasoning && (ratio >= 2 || ratio <= 0.5)) {
      warning =
        warning ||
        "Seasonings don't always scale linearly — start with slightly less and taste as you cook.";
    } else if (ratio > 3 || ratio < 0.25) {
      warning =
        warning || "Large batch change — taste and adjust texture & seasoning carefully.";
    }

    const normalized = looksWhole
      ? { amount: scaledAmount, unit: ing.unit, promoted: false }
      : smartNormalizeUnit(scaledAmount, ing.unit);

    const displayAmount = formatKitchenAmount(normalized.amount, normalized.unit);
    const promotedFrom = normalized.promoted
      ? `${Math.round(scaledAmount * 100) / 100} ${ing.unit}`
      : null;

    return {
      ...ing,
      scaledAmount,
      displayAmount,
      displayUnit: normalized.unit,
      gramEquivalent,
      promotedFrom,
      calculation,
      warning,
    };
  });
}

/**
 * Careful cooking time estimate — does NOT blindly double time when servings double.
 */
export function estimateCookingTime(baseCookMinutes = 0, baseServings = 4, targetServings = 4) {
  if (!baseCookMinutes || baseCookMinutes <= 0 || !baseServings || !targetServings) {
    return {
      estimatedMinutes: baseCookMinutes || 0,
      warning: "Actual cooking time depends on equipment, quantity, and method.",
    };
  }

  const ratio = targetServings / baseServings;
  const factor = Math.pow(ratio, 0.35);
  const estimatedMinutes = Math.max(1, Math.round(baseCookMinutes * factor));

  return {
    estimatedMinutes,
    warning:
      "Time is an estimate only. Actual time depends on pan size, heat, and batch volume. Always check food is fully cooked.",
  };
}
