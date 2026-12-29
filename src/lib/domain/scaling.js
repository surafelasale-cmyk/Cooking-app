/**
 * Pure JavaScript serving & cooking time scaler (no React, no Supabase).
 * Implements Milestone 8 scaling rules.
 */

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
      return { ...ing, scaledAmount: null, calculation: "no set amount", warning: null };
    }

    const baseAmount = Number(ing.amount);
    const rule = ing.scalingRule || "proportional";
    let scaledAmount = baseAmount * ratio;
    let calculation = `${baseAmount} × (${targetServings} / ${baseServings})`;
    let warning = null;

    if (rule === "whole_units") {
      const rounded = Math.max(1, Math.round(scaledAmount));
      if (Math.abs(rounded - scaledAmount) > 0.25) {
        warning = `Rounded ${scaledAmount.toFixed(2)} to ${rounded} whole unit(s).`;
      }
      scaledAmount = rounded;
      calculation += " → rounded to whole unit";
    } else if (rule === "min_amount" && ing.minAmount != null) {
      if (scaledAmount < Number(ing.minAmount)) {
        scaledAmount = Number(ing.minAmount);
        warning = `Kept at minimum amount (${ing.minAmount} ${ing.unit || ""}).`;
      }
      calculation += ` → min ${ing.minAmount}`;
    } else {
      scaledAmount = Math.round(scaledAmount * 100) / 100;
    }

    if (ratio > 3 || ratio < 0.25) {
      warning = warning || "Large scaling change — taste and adjust seasoning carefully.";
    }

    return {
      ...ing,
      scaledAmount,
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
  // Sub-linear scaling factor (power of 0.35)
  const factor = Math.pow(ratio, 0.35);
  const estimatedMinutes = Math.max(1, Math.round(baseCookMinutes * factor));

  return {
    estimatedMinutes,
    warning:
      "Time is an estimate only. Actual time depends on equipment, amount, and method. Always verify food is fully cooked.",
  };
}
