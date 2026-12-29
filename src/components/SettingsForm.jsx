"use client";

import { useState } from "react";
import Link from "next/link";
import { updateProfile } from "@/lib/actions/account";

export default function SettingsForm({ profile, email }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(formData) {
    setError("");
    setMessage("");
    setSaving(true);
    const res = await updateProfile(formData);
    setSaving(false);
    if (res?.error) setError(res.error);
    else setMessage("Settings saved.");
  }

  return (
    <form
      action={handleSubmit}
      className="max-w-xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6"
    >
      <div className="rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-600">
        Signed in as <strong>{email}</strong> · Status:{" "}
        <strong className="capitalize">{profile.status}</strong> · Role:{" "}
        <strong className="capitalize">{profile.role}</strong>
      </div>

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

      <div>
        <label htmlFor="displayName" className="block text-sm font-medium text-stone-700">
          Display name
        </label>
        <input
          id="displayName"
          name="displayName"
          defaultValue={profile.display_name || ""}
          required
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="username" className="block text-sm font-medium text-stone-700">
          Username (public)
        </label>
        <input
          id="username"
          name="username"
          defaultValue={profile.username || ""}
          placeholder="e.g. chef_alex"
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="unitSystem" className="block text-sm font-medium text-stone-700">
            Measurement system
          </label>
          <select
            id="unitSystem"
            name="unitSystem"
            defaultValue={profile.unit_system || "metric"}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="metric">Metric (g, kg, ml, L, °C)</option>
            <option value="imperial">Imperial (cups, spoons, °F)</option>
          </select>
        </div>

        <div>
          <label htmlFor="language" className="block text-sm font-medium text-stone-700">
            Language
          </label>
          <select
            id="language"
            name="language"
            defaultValue={profile.language || "en"}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="en">English</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save settings"}
        </button>
        <div className="flex gap-4 text-sm">
          <Link href={`/profile/${profile.id}`} className="text-orange-600 underline">
            View public profile
          </Link>
          <Link href="/reset-password" className="text-stone-600 underline">
            Reset password
          </Link>
        </div>
      </div>
    </form>
  );
}
