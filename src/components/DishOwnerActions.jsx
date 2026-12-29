"use client";

import { useState } from "react";
import { Pencil, PlusCircle, Plus, Trash2 } from "lucide-react";
import {
  updateDish,
  softDeleteDish,
  createVersionForDish,
} from "@/lib/actions/recipes";

export default function DishOwnerActions({
  dish,
  dishIngredients = [],
  allIngredients = [],
  categories = [],
  canEdit = false,
  isSignedIn = false,
}) {
  const [panel, setPanel] = useState(null); // "edit" | "version" | null
  const [removedIds, setRemovedIds] = useState([]);
  const [addedRows, setAddedRows] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isSignedIn) return null;

  function toggleRemoved(ingId) {
    setRemovedIds((prev) =>
      prev.includes(ingId) ? prev.filter((id) => id !== ingId) : [...prev, ingId]
    );
  }

  function addIngredientRow() {
    setAddedRows((prev) => [
      ...prev,
      {
        ingredientId: allIngredients[0]?.id || "",
        amount: "",
        unit: allIngredients[0]?.default_unit || "g",
        isOptional: false,
      },
    ]);
  }

  function updateAddedRow(idx, patch) {
    setAddedRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function removeAddedRow(idx) {
    setAddedRows((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleUpdate(formData) {
    setError("");
    setMessage("");
    formData.set("removedIngredientIdsJson", JSON.stringify(removedIds));
    formData.set(
      "addedIngredientsJson",
      JSON.stringify(addedRows.filter((r) => r.ingredientId))
    );
    setBusy(true);
    const res = await updateDish(dish.id, formData);
    setBusy(false);
    if (res?.error) setError(res.error);
    else {
      setMessage("Dish updated.");
      setRemovedIds([]);
      setAddedRows([]);
      setPanel(null);
    }
  }

  async function handleAddVersion(formData) {
    setError("");
    setMessage("");

    const changes = [
      ...removedIds.map((ingredientId) => ({
        ingredientId,
        changeType: "remove",
      })),
      ...addedRows
        .filter((r) => r.ingredientId)
        .map((r) => ({
          ingredientId: r.ingredientId,
          changeType: "add",
          amount: r.amount,
          unit: r.unit,
          isOptional: r.isOptional,
        })),
    ];
    formData.set("ingredientChangesJson", JSON.stringify(changes));

    setBusy(true);
    const res = await createVersionForDish(dish.id, formData);
    setBusy(false);
    if (res?.error) setError(res.error);
    else {
      setMessage("New version added.");
      setRemovedIds([]);
      setAddedRows([]);
      setPanel(null);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Move "${dish.title}" to trash?`)) return;
    setError("");
    setBusy(true);
    const res = await softDeleteDish(dish.id);
    setBusy(false);
    if (res?.error) setError(res.error);
  }

  function switchPanel(target) {
    setError("");
    setMessage("");
    setRemovedIds([]);
    setAddedRows([]);
    setPanel((prev) => (prev === target ? null : target));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => switchPanel("version")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-700"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Add version
        </button>

        {canEdit && (
          <>
            <button
              type="button"
              onClick={() => switchPanel("edit")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit dish
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete dish
            </button>
          </>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <datalist id="common-units-owner">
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
      {message && (
        <div role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {panel === "edit" && canEdit && (
        <form
          action={handleUpdate}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-4"
        >
          <h3 className="text-sm font-semibold text-stone-900">Edit dish</h3>
          <input
            name="title"
            defaultValue={dish.title}
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <div>
            <label
              htmlFor="edit-dish-category"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              Category
            </label>
            <select
              id="edit-dish-category"
              name="categoryId"
              defaultValue={dish.category_id || ""}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <textarea
            name="description"
            defaultValue={dish.description || ""}
            rows={2}
            placeholder="Description"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <div>
            <label
              htmlFor="edit-dish-youtube"
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              YouTube video link (optional)
            </label>
            <input
              id="edit-dish-youtube"
              name="youtubeUrl"
              type="url"
              defaultValue={dish.youtube_url || ""}
              placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          {dishIngredients.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-stone-700">
                Existing ingredients (check any to remove):
              </p>
              <div className="flex flex-wrap gap-2">
                {dishIngredients.map((item) => {
                  const isRemoved = removedIds.includes(item.ingredient_id);
                  return (
                    <label
                      key={item.id}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs cursor-pointer ${
                        isRemoved
                          ? "border-red-300 bg-red-50 text-red-700 line-through"
                          : "border-stone-300 bg-stone-50 text-stone-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isRemoved}
                        onChange={() => toggleRemoved(item.ingredient_id)}
                      />
                      {item.ingredients?.canonical_name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-stone-700">Add new ingredients:</p>
              <button
                type="button"
                onClick={addIngredientRow}
                disabled={allIngredients.length === 0}
                className="inline-flex items-center gap-1 rounded border border-stone-300 px-2 py-1 text-xs hover:bg-stone-50 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add ingredient
              </button>
            </div>
            {addedRows.map((row, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
                <select
                  value={row.ingredientId}
                  onChange={(e) => updateAddedRow(idx, { ingredientId: e.target.value })}
                  className="sm:col-span-4 rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
                >
                  {allIngredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.canonical_name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 1/4 or 2"
                  value={row.amount}
                  onChange={(e) => updateAddedRow(idx, { amount: e.target.value })}
                  className="sm:col-span-3 rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
                />
                <input
                  type="text"
                  list="common-units-owner"
                  placeholder="Unit (g, tsp...)"
                  value={row.unit}
                  onChange={(e) =>
                    updateAddedRow(idx, { unit: e.target.value.replace(/\d/g, "") })
                  }
                  className="sm:col-span-2 rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
                />
                <label className="sm:col-span-2 flex items-center gap-1 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={row.isOptional}
                    onChange={(e) => updateAddedRow(idx, { isOptional: e.target.checked })}
                  />
                  Optional
                </label>
                <button
                  type="button"
                  onClick={() => removeAddedRow(idx)}
                  aria-label="Remove added ingredient"
                  className="sm:col-span-1 text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              {busy ? "Saving..." : "Save changes"}
            </button>
            <button
              type="button"
              onClick={() => setPanel(null)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs text-stone-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {panel === "version" && (
        <form
          action={handleAddVersion}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-4"
        >
          <h3 className="text-sm font-semibold text-stone-900">Add a new version</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              name="versionName"
              required
              placeholder="e.g. Spicy, Cheese, Vegan"
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <select
              name="difficulty"
              defaultValue="easy"
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <input
              name="servings"
              type="number"
              min="1"
              defaultValue="4"
              placeholder="Servings"
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                name="prepTimeMin"
                type="number"
                min="0"
                defaultValue="10"
                placeholder="Prep min"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
              <input
                name="cookTimeMin"
                type="number"
                min="0"
                defaultValue="20"
                placeholder="Cook min"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Remove existing shared ingredients */}
          {dishIngredients.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-stone-700">
                Existing ingredients (check any to remove in this version):
              </p>
              <div className="flex flex-wrap gap-2">
                {dishIngredients.map((item) => {
                  const isRemoved = removedIds.includes(item.ingredient_id);
                  return (
                    <label
                      key={item.id}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs cursor-pointer ${
                        isRemoved
                          ? "border-red-300 bg-red-50 text-red-700 line-through"
                          : "border-stone-300 bg-stone-50 text-stone-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isRemoved}
                        onChange={() => toggleRemoved(item.ingredient_id)}
                      />
                      {item.ingredients?.canonical_name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add new ingredients */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-stone-700">
                Add new ingredients for this version:
              </p>
              <button
                type="button"
                onClick={addIngredientRow}
                disabled={allIngredients.length === 0}
                className="inline-flex items-center gap-1 rounded border border-stone-300 px-2 py-1 text-xs hover:bg-stone-50 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add ingredient
              </button>
            </div>
            {addedRows.map((row, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
                <select
                  value={row.ingredientId}
                  onChange={(e) => updateAddedRow(idx, { ingredientId: e.target.value })}
                  className="sm:col-span-4 rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
                >
                  {allIngredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.canonical_name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 1/4 or 2"
                  value={row.amount}
                  onChange={(e) => updateAddedRow(idx, { amount: e.target.value })}
                  className="sm:col-span-3 rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
                />
                <input
                  type="text"
                  list="common-units-owner"
                  placeholder="Unit (g, tsp...)"
                  value={row.unit}
                  onChange={(e) =>
                    updateAddedRow(idx, { unit: e.target.value.replace(/\d/g, "") })
                  }
                  className="sm:col-span-2 rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
                />
                <label className="sm:col-span-2 flex items-center gap-1 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={row.isOptional}
                    onChange={(e) => updateAddedRow(idx, { isOptional: e.target.checked })}
                  />
                  Optional
                </label>
                <button
                  type="button"
                  onClick={() => removeAddedRow(idx)}
                  aria-label="Remove added ingredient"
                  className="sm:col-span-1 text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <textarea
            name="steps"
            rows={3}
            placeholder="Steps (one per line)"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              {busy ? "Adding..." : "Add version"}
            </button>
            <button
              type="button"
              onClick={() => setPanel(null)}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs text-stone-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
