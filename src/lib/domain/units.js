/**
 * Pure JavaScript unit & temperature converter (no React, no Supabase).
 * Supports: g, kg, ml, L, spoons (tbsp/tsp), cups, pieces, and °C / °F.
 */

const UNIT_TO_ML = {
  ml: 1,
  l: 1000,
  tsp: 5,
  tbsp: 15,
  cup: 240,
};

const UNIT_TO_G = {
  g: 1,
  kg: 1000,
};

export function convertTemperature(value, toUnit) {
  if (value == null || Number.isNaN(Number(value))) return value;
  const num = Number(value);
  if (toUnit === "F") return Math.round((num * 9) / 5 + 32);
  if (toUnit === "C") return Math.round(((num - 32) * 5) / 9);
  return num;
}

/**
 * Convert an ingredient amount between units when conversion data allows.
 * Falls back to keeping the original unit if density or piece weight is missing.
 */
export function convertAmount(amount, fromUnit, toUnit, meta = {}) {
  if (amount == null || Number.isNaN(Number(amount))) {
    return { amount, unit: fromUnit, converted: false };
  }

  const val = Number(amount);
  const from = String(fromUnit || "").toLowerCase();
  const to = String(toUnit || "").toLowerCase();

  if (from === to) {
    return { amount: val, unit: fromUnit, converted: false };
  }

  // Mass ↔ Mass
  if (UNIT_TO_G[from] && UNIT_TO_G[to]) {
    const g = val * UNIT_TO_G[from];
    return { amount: round2(g / UNIT_TO_G[to]), unit: toUnit, converted: true };
  }

  // Volume ↔ Volume
  if (UNIT_TO_ML[from] && UNIT_TO_ML[to]) {
    const ml = val * UNIT_TO_ML[from];
    return { amount: round2(ml / UNIT_TO_ML[to]), unit: toUnit, converted: true };
  }

  // Mass ↔ Volume (requires density_g_per_ml)
  if (meta.densityGPerMl) {
    const d = Number(meta.densityGPerMl);
    if (UNIT_TO_G[from] && UNIT_TO_ML[to]) {
      const ml = (val * UNIT_TO_G[from]) / d;
      return { amount: round2(ml / UNIT_TO_ML[to]), unit: toUnit, converted: true };
    }
    if (UNIT_TO_ML[from] && UNIT_TO_G[to]) {
      const g = val * UNIT_TO_ML[from] * d;
      return { amount: round2(g / UNIT_TO_G[to]), unit: toUnit, converted: true };
    }
  }

  // Piece ↔ Mass (requires avg_piece_weight_g)
  if (meta.avgPieceWeightG) {
    const w = Number(meta.avgPieceWeightG);
    if (from === "piece" && UNIT_TO_G[to]) {
      return { amount: round2((val * w) / UNIT_TO_G[to]), unit: toUnit, converted: true };
    }
    if (UNIT_TO_G[from] && to === "piece") {
      return { amount: round2((val * UNIT_TO_G[from]) / w), unit: toUnit, converted: true };
    }
  }

  // Fallback: keep original unit
  return { amount: val, unit: fromUnit, converted: false };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
