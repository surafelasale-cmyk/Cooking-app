"use client";

import { useState } from "react";
import { addIngredient } from "@/lib/actions/ingredients";

export default function AddIngredientForm({ existingIngredients = [] }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const suggestions =
    name.trim().length >= 2
      ? existingIngredients.filter((ing) =>
          ing.canonical_name.toLowerCase().includes(name.trim().toLowerCase())
        )
      : [];

  async function handleSubmit(formData) {
    setError("");
    setMessage("");
    setSaving(true);
    const res = await addIngredient(formData);
    setSaving(false);
    if (res?.error) setError(res.error);
    else {
      setMessage(`Added "${res.ingredient.canonical_name}".`);
      setName("");
    }
  }

  return (
    <form
      action={handleSubmit}
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6"
    >
      <h2 className="text-lg font-semibold text-stone-900">Add ingredient</h2>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="canonicalName" className="block text-sm font-medium text-stone-700">
            Main name
          </label>
          <input
            id="canonicalName"
            name="canonicalName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Spring onion"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          {suggestions.length > 0 && (
            <p className="mt-1 text-xs text-amber-700">
              Similar existing:{" "}
              {suggestions.slice(0, 4).map((s) => s.canonical_name).join(", ")}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="defaultUnit" className="block text-sm font-medium text-stone-700">
            Default unit
          </label>
          <select
            id="defaultUnit"
            name="defaultUnit"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="g">g</option>
            <option value="kg">kg</option>
            <option value="ml">ml</option>
            <option value="L">L</option>
            <option value="tbsp">tbsp</option>
            <option value="tsp">tsp</option>
            <option value="cup">cup</option>
            <option value="piece">piece</option>
          </select>
        </div>

        <div>
          <label htmlFor="densityGPerMl" className="block text-sm font-medium text-stone-700">
            Density (g/ml, optional)
          </label>
          <input
            id="densityGPerMl"
            name="densityGPerMl"
            type="number"
            step="0.001"
            placeholder="e.g. 0.53 for flour"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="avgPieceWeightG" className="block text-sm font-medium text-stone-700">
            Avg piece weight (g, optional)
          </label>
          <input
            id="avgPieceWeightG"
            name="avgPieceWeightG"
            type="number"
            step="0.1"
            placeholder="e.g. 50 for egg"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="aliases" className="block text-sm font-medium text-stone-700">
            Other names (comma-separated)
          </label>
          <input
            id="aliases"
            name="aliases"
            placeholder="scallion, green onion"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="allergenTags" className="block text-sm font-medium text-stone-700">
            Allergens (comma-separated)
          </label>
          <input
            id="allergenTags"
            name="allergenTags"
            placeholder="nuts, milk, egg, gluten"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-60"
      >
        {saving ? "Adding..." : "Add ingredient"}
      </button>
    </form>
  );
}
