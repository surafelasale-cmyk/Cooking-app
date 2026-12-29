import { describe, it, expect } from "vitest";
import { matchRecipesByIngredients } from "../src/lib/domain/matching.js";
import { scaleIngredients, estimateCookingTime } from "../src/lib/domain/scaling.js";
import { convertAmount, convertTemperature } from "../src/lib/domain/units.js";

describe("Cooking Assistant — matching", () => {
  const sampleRecipes = [
    {
      id: "d1",
      title: "Pancakes",
      versionId: "v1",
      versionName: "Classic",
      difficulty: "easy",
      cookTimeMin: 15,
      ingredients: [
        { name: "flour", amount: 200, unit: "g" },
        { name: "milk", amount: 300, unit: "ml" },
        { name: "egg", amount: 2, unit: "piece", swaps: ["flax egg"] },
        { name: "vanilla", isOptional: true },
      ],
    },
  ];

  it("ignores missing optional ingredients for exact match", () => {
    const res = matchRecipesByIngredients(
      [
        { name: "flour", amount: 500, amountType: "exact" },
        { name: "milk", amount: 500, amountType: "exact" },
        { name: "egg", amount: 4, amountType: "exact" },
      ],
      sampleRecipes
    );
    expect(res.exactMatches).toHaveLength(1);
    expect(res.exactMatches[0].matchPercent).toBe(100);
  });

  it("matches plurals and aliases accurately", () => {
    const pluralRecipes = [
      {
        id: "d2",
        title: "Omelette",
        versionId: "v2",
        versionName: "Classic",
        difficulty: "easy",
        cookTimeMin: 10,
        ingredients: [
          { name: "Eggs", amount: 2, unit: "piece" },
          { name: "Spring onion", aliases: ["scallion"], amount: 1, unit: "piece" },
        ],
      },
    ];
    const res = matchRecipesByIngredients(
      [
        { name: "egg", amountType: "boolean" },
        { name: "scallions", amountType: "boolean" },
      ],
      pluralRecipes
    );
    expect(res.exactMatches).toHaveLength(1);
    expect(res.exactMatches[0].matchPercent).toBe(100);
  });

  it("only counts a swap after user accepts it", () => {
    const unaccepted = matchRecipesByIngredients(
      [
        { name: "flour", amountType: "boolean" },
        { name: "milk", amountType: "boolean" },
        { name: "flax egg", amountType: "boolean" },
      ],
      sampleRecipes
    );
    expect(unaccepted.exactMatches).toHaveLength(0);
    expect(unaccepted.almostMatches).toHaveLength(1);

    const accepted = matchRecipesByIngredients(
      [
        { name: "flour", amountType: "boolean" },
        { name: "milk", amountType: "boolean" },
        { name: "flax egg", amountType: "boolean" },
      ],
      sampleRecipes,
      { acceptedSwaps: { v1: ["flax egg"] } }
    );
    expect(accepted.exactMatches).toHaveLength(1);
  });
});

describe("Scaling & Units", () => {
  it("scales ingredients proportionally and rounds whole units", () => {
    const scaled = scaleIngredients(
      [
        { name: "flour", amount: 400, unit: "g", scalingRule: "proportional" },
        { name: "egg", amount: 2, unit: "piece", scalingRule: "whole_units" },
      ],
      4,
      2
    );
    expect(scaled[0].scaledAmount).toBe(200);
    expect(scaled[1].scaledAmount).toBe(1);
    expect(scaled[1].gramEquivalent).toBe(50);

    const fractionalEggs = scaleIngredients(
      [{ name: "egg", amount: 1, unit: "piece", scalingRule: "whole_units" }],
      2,
      3
    );
    expect(fractionalEggs[0].scaledAmount).toBe(2);
    expect(fractionalEggs[0].gramEquivalent).toBe(75);
    expect(fractionalEggs[0].warning).toContain("75 g");
  });

  it("does not blindly double cooking time when servings double", () => {
    const est = estimateCookingTime(20, 4, 8);
    expect(est.estimatedMinutes).toBeGreaterThan(20);
    expect(est.estimatedMinutes).toBeLessThan(40);
  });

  it("converts temperatures and falls back when density is missing", () => {
    expect(convertTemperature(180, "F")).toBe(356);
    expect(convertTemperature(356, "C")).toBe(180);
    const fallback = convertAmount(100, "g", "cup");
    expect(fallback.converted).toBe(false);
    expect(fallback.unit).toBe("g");
  });
});
