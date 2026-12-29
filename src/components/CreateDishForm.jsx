"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { createDishWithVersion } from "@/lib/actions/recipes";

export default function CreateDishForm({ categories = [], ingredients = [] }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function addRow() {
    setRows((prev) => [
      ...prev,
      {
        ingredientId: ingredients[0]?.id || "",
        amount: "",
        unit: ingredients[0]?.default_unit || "g",
        isOptional: false,
        preparation: "",
        scalingRule: "proportional",
      },
    ]);
  }

  function updateRow(idx, patch) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function removeRow(idx) {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(formData) {
    setError("");
    formData.set(
      "ingredientsJson",
      JSON.stringify(rows.filter((r) => r.ingredientId))
    );
    setSubmitting(true);
    const res = await createDishWithVersion(formData);
    setSubmitting(false);
    if (res?.error) setError(res.error);
  }

  return (
    <form
      action={handleSubmit}
      className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6"
    >
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-stone-700">
            Dish name
          </label>
          <input
            id="title"
            name="title"
            required
            placeholder="e.g. Burger"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="versionName" className="block text-sm font-medium text-stone-700">
            First version name
          </label>
          <input
            id="versionName"
            name="versionName"
            required
            defaultValue="Classic"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="categoryId" className="block text-sm font-medium text-stone-700">
            Category
          </label>
          <select
            id="categoryId"
            name="categoryId"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="difficulty" className="block text-sm font-medium text-stone-700">
            Difficulty
          </label>
          <select
            id="difficulty"
            name="difficulty"
            defaultValue="easy"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-stone-700">
          Short description
        </label>
        <textarea
          id="description"
          name="description"
          rows={2}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="youtubeUrl" className="block text-sm font-medium text-stone-700">
          YouTube video link (optional)
        </label>
        <input
          id="youtubeUrl"
          name="youtubeUrl"
          type="url"
          placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="servings" className="block text-sm font-medium text-stone-700">
            Servings
          </label>
          <input
            id="servings"
            name="servings"
            type="number"
            step="0.5"
            min="0.5"
            defaultValue="4"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="prepTimeMin" className="block text-sm font-medium text-stone-700">
            Prep time (min)
          </label>
          <input
            id="prepTimeMin"
            name="prepTimeMin"
            type="number"
            min="0"
            defaultValue="10"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="cookTimeMin" className="block text-sm font-medium text-stone-700">
            Cook time (min)
          </label>
          <input
            id="cookTimeMin"
            name="cookTimeMin"
            type="number"
            min="0"
            defaultValue="20"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-900">Ingredients</h2>
          <div className="flex gap-3">
            <Link href="/ingredients" className="text-xs text-orange-600 underline">
              Manage ingredients
            </Link>
            <button
              type="button"
              onClick={addRow}
              disabled={ingredients.length === 0}
              className="inline-flex items-center gap-1 rounded-md border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add row
            </button>
          </div>
        </div>

        {ingredients.length === 0 && (
          <p className="text-xs text-amber-700">
            Add ingredients on the <Link href="/ingredients" className="underline">Ingredients</Link> page first so you can pick them here.
          </p>
        )}

        {rows.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-2 rounded-lg border border-stone-200 bg-stone-50 p-3 sm:grid-cols-12 sm:items-center sm:border-0 sm:bg-transparent sm:p-0"
          >
            <select
              value={row.ingredientId}
              onChange={(e) => updateRow(idx, { ingredientId: e.target.value })}
              className="w-full sm:col-span-4 rounded-lg border border-stone-300 bg-white px-2 py-2 sm:py-1.5 text-sm"
            >
              {ingredients.map((ing) => (
                <option key={ing.id} value={ing.id}>
                  {ing.canonical_name}
                </option>
              ))}
            </select>
            <input
              type="text"
              inputMode="decimal"
              placeholder="e.g. 1/4 or 200"
              value={row.amount}
              onChange={(e) => updateRow(idx, { amount: e.target.value })}
              className="w-full sm:col-span-2 rounded-lg border border-stone-300 bg-white px-2 py-2 sm:py-1.5 text-sm"
            />
            <input
              type="text"
              list="common-units"
              placeholder="Unit (g, tsp, cup...)"
              value={row.unit}
              onChange={(e) =>
                updateRow(idx, { unit: e.target.value.replace(/\d/g, "") })
              }
              className="w-full sm:col-span-2 rounded-lg border border-stone-300 bg-white px-2 py-2 sm:py-1.5 text-sm"
            />
            <label className="sm:col-span-3 flex items-center gap-1.5 text-xs text-stone-600">
              <input
                type="checkbox"
                checked={row.isOptional}
                onChange={(e) => updateRow(idx, { isOptional: e.target.checked })}
              />
              Optional
            </label>
            <button
              type="button"
              onClick={() => removeRow(idx)}
              aria-label="Remove ingredient"
              className="sm:col-span-1 justify-self-end sm:justify-self-center text-stone-400 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <div>
        <label htmlFor="steps" className="block text-sm font-medium text-stone-700">
          Steps (one step per line)
        </label>
        <textarea
          id="steps"
          name="steps"
          rows={5}
          placeholder={"Chop the onions.\nHeat oil in a pan.\nCook until golden."}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </div>

      <datalist id="common-units">
        <option value="g" />
        <option value="kg" />
        <option value="ml" />
        <option value="L" />
        <option value="tsp" />
        <option value="tbsp" />
        <option value="cup" />
        <option value="piece" />
        <option value="slice" />
        <option value="pinch" />
      </datalist>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-60"
      >
        {submitting ? "Publishing..." : "Publish dish"}
      </button>
    </form>
  );
}
