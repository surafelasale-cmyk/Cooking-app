"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { matchRecipesByIngredients } from "@/lib/domain/matching";
import { scaleIngredients, estimateCookingTime } from "@/lib/domain/scaling";

export default function CookingAssistantClient({ recipes = [] }) {
  const [mode, setMode] = useState("ingredients"); // "ingredients" | "dish"
  const [inputText, setInputText] = useState("");
  const [includeBasics, setIncludeBasics] = useState(true);
  const [selectedDishId, setSelectedDishId] = useState(recipes[0]?.id || "");
  const [targetServings, setTargetServings] = useState(4);
  const [acceptedSwaps, setAcceptedSwaps] = useState({});

  const availableList = useMemo(() => {
    return inputText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, amountType: "boolean" }));
  }, [inputText]);

  const results = useMemo(() => {
    return matchRecipesByIngredients(availableList, recipes, {
      includeBasics,
      acceptedSwaps,
    });
  }, [availableList, recipes, includeBasics, acceptedSwaps]);

  const selectedRecipe = recipes.find((r) => r.id === selectedDishId);
  const scaledItems = selectedRecipe
    ? scaleIngredients(
        selectedRecipe.ingredients,
        selectedRecipe.servings || 4,
        targetServings
      )
    : [];
  const timeEstimate = selectedRecipe
    ? estimateCookingTime(
        selectedRecipe.cookTimeMin,
        selectedRecipe.servings || 4,
        targetServings
      )
    : null;

  function renderGroup(title, items, badgeClass) {
    if (!items.length) return null;
    return (
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">
          {title} <span className="text-sm font-normal text-stone-500">({items.length})</span>
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((r) => (
            <div key={r.versionId} className="rounded-xl border border-stone-200 bg-white p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/recipes/${r.id}`}
                  className="font-semibold text-stone-900 hover:text-orange-600"
                >
                  {r.title} <span className="text-sm font-normal text-stone-500">({r.versionName})</span>
                </Link>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
                  {r.matchPercent}% match
                </span>
              </div>
              <p className="text-xs text-stone-500 capitalize">
                {r.difficulty} · {r.cookTimeMin} min cook
              </p>
              {r.missing.length > 0 && (
                <p className="text-xs text-red-700">
                  Missing: {r.missing.map((m) => m.name).join(", ")}
                </p>
              )}
              {r.suggestedSwaps.length > 0 && (
                <div className="space-y-1">
                  {r.suggestedSwaps.map((sw, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setAcceptedSwaps((prev) => ({
                          ...prev,
                          [r.versionId]: [...(prev[r.versionId] || []), sw.swapWith],
                        }))
                      }
                      className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800 hover:bg-amber-100"
                    >
                      Accept swap: use {sw.swapWith} for {sw.missing}
                    </button>
                  ))}
                </div>
              )}
              {r.warnings.length > 0 && (
                <p className="text-xs text-amber-700">{r.warnings[0]}</p>
              )}
              <div className="pt-1">
                <Link
                  href={`/cook/${r.id}`}
                  className="text-xs font-medium text-orange-600 underline"
                >
                  Start cooking mode →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode("ingredients")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            mode === "ingredients"
              ? "bg-orange-600 text-white"
              : "border border-stone-300 bg-white text-stone-700"
          }`}
        >
          Ingredients first
        </button>
        <button
          type="button"
          onClick={() => setMode("dish")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            mode === "dish"
              ? "bg-orange-600 text-white"
              : "border border-stone-300 bg-white text-stone-700"
          }`}
        >
          Dish first &amp; scaler
        </button>
      </div>

      {mode === "ingredients" ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
            <label htmlFor="have-ingredients" className="block text-sm font-medium text-stone-700">
              What ingredients do you have? (comma-separated)
            </label>
            <input
              id="have-ingredients"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="e.g. flour, milk, eggs, butter"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <label className="inline-flex items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={includeBasics}
                onChange={(e) => setIncludeBasics(e.target.checked)}
              />
              I have the basics (water, salt, pepper)
            </label>
          </div>

          {recipes.length === 0 ? (
            <p className="text-sm text-stone-600">
              No published recipes yet. <Link href="/create" className="text-orange-600 underline">Create a dish</Link> to start matching!
            </p>
          ) : (
            <div className="space-y-6">
              {renderGroup("Exact matches (best)", results.exactMatches, "bg-emerald-50 text-emerald-700")}
              {renderGroup("Almost matches (1–2 missing)", results.almostMatches, "bg-amber-50 text-amber-700")}
              {renderGroup("More dishes you can unlock", results.unlockableMatches, "bg-stone-100 text-stone-700")}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6">
          {recipes.length === 0 ? (
            <p className="text-sm text-stone-600">No published recipes yet.</p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pick-dish" className="block text-sm font-medium text-stone-700">
                    Choose a dish
                  </label>
                  <select
                    id="pick-dish"
                    value={selectedDishId}
                    onChange={(e) => setSelectedDishId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  >
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.versionName})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="scale-servings" className="block text-sm font-medium text-stone-700">
                    Servings
                  </label>
                  <input
                    id="scale-servings"
                    type="number"
                    min="1"
                    step="1"
                    value={targetServings}
                    onChange={(e) => setTargetServings(Number(e.target.value) || 1)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {timeEstimate && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <strong>Estimated cook time:</strong> ~{timeEstimate.estimatedMinutes} min.{" "}
                  {timeEstimate.warning}
                </div>
              )}

              <ul className="divide-y divide-stone-100 text-sm">
                {scaledItems.map((ing, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between py-2 gap-2">
                    <span>
                      {ing.name}{" "}
                      {ing.isOptional && <span className="text-xs text-stone-400">(optional)</span>}
                    </span>
                    <div className="text-right">
                      <span className="font-semibold text-stone-900">
                        {ing.scaledAmount != null ? `${ing.scaledAmount} ${ing.unit || ""}` : ing.unit}
                      </span>
                      <div className="text-[11px] text-stone-500">{ing.calculation}</div>
                      {ing.warning && (
                        <div className="text-[11px] text-amber-700">{ing.warning}</div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
