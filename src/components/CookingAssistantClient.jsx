"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Sparkles, Check, Plus, X, Scale, Thermometer } from "lucide-react";
import {
  matchRecipesByIngredients,
  normalizeIngredientName,
} from "@/lib/domain/matching";
import { scaleIngredients, estimateCookingTime } from "@/lib/domain/scaling";
import { convertTemperature } from "@/lib/domain/units";
import { getDishCoverImage } from "@/lib/images";
import { translateFoodText, translateUnit } from "@/lib/amharicNames";

export default function CookingAssistantClient({
  recipes = [],
  allIngredients = [],
  locale = "en",
}) {
  const [mode, setMode] = useState("ingredients"); // "ingredients" | "dish"

  // Ingredients-first state
  const [selectedNames, setSelectedNames] = useState([]);
  const [draftInput, setDraftInput] = useState("");
  const [includeBasics, setIncludeBasics] = useState(true);
  const [acceptedSwaps, setAcceptedSwaps] = useState({});

  // Dish-first & Smart Scaler state
  const [selectedVersionId, setSelectedVersionId] = useState(
    recipes[0]?.versionId || ""
  );
  const selectedRecipe = recipes.find((r) => r.versionId === selectedVersionId);
  const [targetServings, setTargetServings] = useState(
    selectedRecipe?.servings || 4
  );
  const [tempUnit, setTempUnit] = useState("C");
  const [sampleOvenC, setSampleOvenC] = useState(180);
  const [preferGramsForEggs, setPreferGramsForEggs] = useState(true);

  function addIngredientName(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return;
    const norm = normalizeIngredientName(clean);
    setSelectedNames((prev) => {
      if (prev.some((p) => normalizeIngredientName(p) === norm)) return prev;
      return [...prev, clean];
    });
    setDraftInput("");
  }

  function removeIngredientName(name) {
    setSelectedNames((prev) => prev.filter((n) => n !== name));
  }

  function handleDraftKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addIngredientName(draftInput);
    }
  }

  // Also include whatever the user is currently typing (even if they haven't pressed Enter yet!)
  const availableList = useMemo(() => {
    const fromTyping = draftInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = [...selectedNames];
    for (const t of fromTyping) {
      if (
        !merged.some(
          (m) => normalizeIngredientName(m) === normalizeIngredientName(t)
        )
      ) {
        merged.push(t);
      }
    }
    return merged.map((name) => ({ name, amountType: "boolean" }));
  }, [selectedNames, draftInput]);

  const suggestions = useMemo(() => {
    const q = normalizeIngredientName(draftInput);
    const picked = new Set(selectedNames.map(normalizeIngredientName));
    return allIngredients
      .filter((ing) => !picked.has(normalizeIngredientName(ing.canonical_name)))
      .filter(
        (ing) =>
          !q || normalizeIngredientName(ing.canonical_name).includes(q)
      )
      .slice(0, 12);
  }, [allIngredients, draftInput, selectedNames]);

  const results = useMemo(() => {
    return matchRecipesByIngredients(availableList, recipes, {
      includeBasics,
      acceptedSwaps,
    });
  }, [availableList, recipes, includeBasics, acceptedSwaps]);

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

  function handleRecipeChange(newVersionId) {
    setSelectedVersionId(newVersionId);
    const next = recipes.find((r) => r.versionId === newVersionId);
    if (next) setTargetServings(next.servings || 4);
  }

  function renderGroup(title, subtitle, items, badgeClass) {
    if (!items.length) return null;
    return (
      <section className="space-y-3">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[#F4F4F0]">
            {title}{" "}
            <span className="font-sans text-xs font-normal text-[#9E9E96]">
              ({items.length})
            </span>
          </h2>
          {subtitle && <p className="text-xs text-[#9E9E96]">{subtitle}</p>}
        </div>

        <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
          {items.map((r) => (
            <div
              key={r.versionId}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#2A2A25] bg-[#1A1A17]"
            >
              <div className="relative h-28 w-full overflow-hidden bg-[#151512]">
                <img
                  src={getDishCoverImage(r.title, r.categoryName)}
                  alt={r.title}
                  className="h-full w-full object-cover opacity-50"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A17] via-[#1A1A17]/50 to-transparent" />
                <span
                  className={`absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
                >
                  {r.matchPercent}% match
                </span>
                <div className="absolute bottom-2 left-4 right-4">
                  <Link
                    href={`/recipes/${r.id}?version=${r.versionId}`}
                    className="font-editorial text-lg font-semibold text-[#F4F4F0] hover:text-[#E5987E]"
                  >
                    {translateFoodText(r.title, locale)}{" "}
                    <span className="font-sans text-xs font-normal text-[#D4A373]">
                      ({translateFoodText(r.versionName, locale)})
                    </span>
                  </Link>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                <div className="space-y-2 text-xs">
                  <p className="uppercase tracking-wider text-[#9E9E96]">
                    {r.difficulty} · {r.cookTimeMin} min cook
                  </p>

                  {r.available.length > 0 && (
                    <p className="text-[#B6C8B2]">
                      <strong>Have:</strong>{" "}
                      {r.available
                        .map((a) =>
                          a.via === "basics"
                            ? `${a.name} (basic)`
                            : a.via === "swap"
                            ? `${a.name} (via ${a.swapWith})`
                            : a.name
                        )
                        .join(", ")}
                    </p>
                  )}

                  {r.missing.length > 0 && (
                    <p className="text-[#F0A4A4]">
                      <strong>Missing:</strong>{" "}
                      {r.missing.map((m) => m.name).join(", ")}
                    </p>
                  )}

                  {r.optional?.length > 0 && (
                    <p className="text-[#9E9E96]">
                      <strong>Optional:</strong>{" "}
                      {r.optional.map((o) => o.name).join(", ")}
                    </p>
                  )}

                  {r.suggestedSwaps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {r.suggestedSwaps.map((sw, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setAcceptedSwaps((prev) => ({
                              ...prev,
                              [r.versionId]: [
                                ...(prev[r.versionId] || []),
                                sw.swapWith,
                              ],
                            }))
                          }
                          className="rounded-full border border-[#D4A373]/40 bg-[#D4A373]/15 px-2.5 py-1 text-[11px] text-[#E6C39C] hover:bg-[#D4A373]/25"
                        >
                          Use {sw.swapWith} for {sw.missing}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#262621] pt-3">
                  <Link
                    href={`/recipes/${r.id}?version=${r.versionId}`}
                    className="text-xs text-[#9E9E96] hover:text-[#F4F4F0]"
                  >
                    View recipe
                  </Link>
                  <Link
                    href={`/cook/${r.id}?version=${r.versionId}`}
                    className="rounded-full bg-[#C86D51] px-3 py-1 text-xs font-semibold text-[#121210] hover:bg-[#D4A373]"
                  >
                    Cook now →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Mode toggle */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode("ingredients")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
            mode === "ingredients"
              ? "bg-[#C86D51] text-[#121210]"
              : "border border-[#30302A] bg-[#1A1A17] text-[#C9C9BE] hover:border-[#C86D51]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Ingredients first
        </button>
        <button
          type="button"
          onClick={() => setMode("dish")}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
            mode === "dish"
              ? "bg-[#C86D51] text-[#121210]"
              : "border border-[#30302A] bg-[#1A1A17] text-[#C9C9BE] hover:border-[#C86D51]"
          }`}
        >
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          Dish first &amp; smart scaler
        </button>
      </div>

      {mode === "ingredients" ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#2A2A25] bg-[#1A1A17] p-5 sm:p-6 space-y-4">
            <div>
              <label
                htmlFor="have-ingredients"
                className="block text-sm font-medium text-[#F4F4F0]"
              >
                What ingredients do you have?
              </label>
              <p className="mt-0.5 text-xs text-[#9E9E96]">
                Type an ingredient and press Enter (or tap pills below). Plurals like &ldquo;egg&rdquo; / &ldquo;eggs&rdquo; match automatically.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  id="have-ingredients"
                  type="text"
                  value={draftInput}
                  onChange={(e) => setDraftInput(e.target.value)}
                  onKeyDown={handleDraftKeyDown}
                  placeholder="Type e.g. flour, egg, milk..."
                  className="w-full flex-1 rounded-lg border px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => addIngredientName(draftInput)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#C86D51] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#121210] hover:bg-[#D4A373]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </button>
              </div>
            </div>

            {/* Selected ingredient pills */}
            {selectedNames.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {selectedNames.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => removeIngredientName(name)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#8A9A86]/50 bg-[#8A9A86]/20 px-3 py-1 text-xs font-medium text-[#D6E2D3] hover:bg-red-500/20 hover:border-red-400/50 hover:text-red-200"
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                    {name}
                    <X className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNames([]);
                    setDraftInput("");
                  }}
                  className="text-xs text-[#9E9E96] underline hover:text-[#F4F4F0]"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Quick-pick suggestions from your real ingredient database */}
            {suggestions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] uppercase tracking-wider text-[#9E9E96]">
                  Quick-add from pantry catalog
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((ing) => (
                    <button
                      key={ing.id}
                      type="button"
                      onClick={() => addIngredientName(ing.canonical_name)}
                      className="rounded-full border border-[#30302A] bg-[#151512] px-3 py-1 text-xs text-[#C9C9BE] hover:border-[#D4A373] hover:text-[#F4F4F0]"
                    >
                      + {translateFoodText(ing.canonical_name, locale)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs text-[#C9C9BE] pt-1">
              <input
                type="checkbox"
                checked={includeBasics}
                onChange={(e) => setIncludeBasics(e.target.checked)}
              />
              I have the basics (water, salt, black pepper)
            </label>
          </div>

          {/* Unlock suggestion pills */}
          {availableList.length > 0 && results.topUnlockItems.length > 0 && (
            <div className="rounded-xl border border-[#D4A373]/30 bg-[#D4A373]/10 p-4 text-xs text-[#E6C39C]">
              <strong>Grab 1 item to unlock more dishes:</strong>{" "}
              <span className="inline-flex flex-wrap gap-1.5 ml-1">
                {results.topUnlockItems.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => addIngredientName(item.name)}
                    className="rounded-full border border-[#D4A373]/40 bg-[#121210]/60 px-2.5 py-0.5 hover:bg-[#D4A373]/25"
                  >
                    + {item.name} ({item.count})
                  </button>
                ))}
              </span>
            </div>
          )}

          {recipes.length === 0 ? (
            <p className="text-sm text-[#9E9E96]">
              No published recipes yet.{" "}
              <Link href="/create" className="text-[#E5987E] underline">
                Create a dish
              </Link>{" "}
              to start matching!
            </p>
          ) : (
            <div className="space-y-8">
              {renderGroup(
                "Exact matches",
                "Every required ingredient is ready (directly or via an accepted swap).",
                results.exactMatches,
                "bg-[#8A9A86]/25 border border-[#8A9A86]/50 text-[#D6E2D3]"
              )}
              {renderGroup(
                "Almost matches",
                "Only 1 or 2 required ingredients away.",
                results.almostMatches,
                "bg-[#D4A373]/25 border border-[#D4A373]/50 text-[#F0D5B8]"
              )}
              {renderGroup(
                "More dishes you can unlock",
                "Matches at least one ingredient you already have.",
                results.unlockableMatches,
                "bg-[#24241F] border border-[#3A3A33] text-[#C9C9BE]"
              )}

              {availableList.length > 0 &&
                results.exactMatches.length === 0 &&
                results.almostMatches.length === 0 &&
                results.unlockableMatches.length === 0 && (
                  <div className="rounded-xl border border-dashed border-[#30302A] bg-[#1A1A17] p-6 text-center text-sm text-[#9E9E96]">
                    None of your recipes use those ingredients yet. Try adding more items from the quick-add list above.
                  </div>
                )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5 rounded-2xl border border-[#2A2A25] bg-[#1A1A17] p-5 sm:p-6">
          {recipes.length === 0 ? (
            <p className="text-sm text-[#9E9E96]">No published recipes yet.</p>
          ) : (
            <>
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pick-dish"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#9E9E96]"
                  >
                    Choose dish &amp; version
                  </label>
                  <select
                    id="pick-dish"
                    value={selectedVersionId}
                    onChange={(e) => handleRecipeChange(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border px-3 py-2 text-sm"
                  >
                    {recipes.map((r) => (
                      <option key={r.versionId} value={r.versionId}>
                        {translateFoodText(r.title, locale)} ({translateFoodText(r.versionName, locale)}) — {r.servings}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="scale-servings"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#9E9E96]"
                  >
                    Target servings (base: {selectedRecipe?.servings || 4})
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="scale-servings"
                      type="number"
                      min="1"
                      step="1"
                      value={targetServings}
                      onChange={(e) =>
                        setTargetServings(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-24 rounded-lg border px-3 py-2 text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[0.5, 1, 1.5, 2, 3].map((mult) => {
                        const val = Math.max(
                          1,
                          Math.round((selectedRecipe?.servings || 4) * mult)
                        );
                        return (
                          <button
                            key={mult}
                            type="button"
                            onClick={() => setTargetServings(val)}
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              targetServings === val
                                ? "bg-[#C86D51] text-[#121210]"
                                : "border border-[#30302A] bg-[#151512] text-[#C9C9BE] hover:border-[#D4A373]"
                            }`}
                          >
                            {mult === 0.5 ? "½×" : `${mult}×`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {timeEstimate && (
                <div className="rounded-xl border border-[#D4A373]/30 bg-[#D4A373]/10 p-3.5 text-xs text-[#E6C39C]">
                  <strong>Estimated cook time:</strong> ~{timeEstimate.estimatedMinutes} min
                  (base {selectedRecipe?.cookTimeMin || 0} min). {timeEstimate.warning}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-[#C9C9BE]">
                  <input
                    type="checkbox"
                    checked={preferGramsForEggs}
                    onChange={(e) => setPreferGramsForEggs(e.target.checked)}
                  />
                  Show eggs &amp; counted items in grams (g) when available
                </label>
              </div>

              <ul className="divide-y divide-[#262621] text-sm">
                {scaledItems.map((ing, i) => {
                  const showGrams = preferGramsForEggs && ing.gramEquivalent != null;
                  return (
                  <li
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div>
                      <span className="font-medium text-[#F4F4F0]">
                        {translateFoodText(ing.name, locale)}
                      </span>
                      {ing.isOptional && (
                        <span className="ml-1.5 text-xs text-[#9E9E96]">
                          (optional)
                        </span>
                      )}
                      {ing.warning && (
                        <div className="mt-0.5 text-[11px] text-[#E6C39C]">
                          {ing.warning}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-base font-semibold text-[#D4A373]">
                        {showGrams
                          ? `${ing.gramEquivalent} ${translateUnit("g", locale)}`
                          : `${ing.displayAmount} ${ing.displayUnit ? translateUnit(ing.displayUnit, locale) : ""}`}
                      </span>
                      {showGrams && (
                        <span className="ml-1.5 text-[11px] text-[#9E9E96]">
                          (≈ {ing.displayAmount} {ing.displayUnit})
                        </span>
                      )}
                      {!showGrams && ing.promotedFrom && (
                        <span className="ml-1.5 text-[11px] text-[#9E9E96]">
                          (from {ing.promotedFrom})
                        </span>
                      )}
                      <div className="text-[11px] text-[#77776F]">
                        {ing.calculation}
                      </div>
                    </div>
                  </li>
                );
                })}
              </ul>

              {/* Quick Oven Temperature Converter */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2A2A25] bg-[#151512] p-3.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#C9C9BE]">
                  <Thermometer className="h-4 w-4 text-[#C86D51]" aria-hidden="true" />
                  Oven temperature converter
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={sampleOvenC}
                    onChange={(e) => setSampleOvenC(Number(e.target.value) || 0)}
                    className="w-20 rounded border px-2 py-1 text-xs"
                  />
                  <span>°C =</span>
                  <strong className="text-[#D4A373]">
                    {tempUnit === "C"
                      ? `${convertTemperature(sampleOvenC, "F")} °F`
                      : `${sampleOvenC} °C`}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setTempUnit((u) => (u === "C" ? "F" : "C"))}
                    className="rounded-full border border-[#30302A] px-2.5 py-0.5 text-[11px] text-[#9E9E96] hover:text-[#F4F4F0]"
                  >
                    Switch
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
