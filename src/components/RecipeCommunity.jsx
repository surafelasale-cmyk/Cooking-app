"use client";

import { useState } from "react";
import { Star, Bookmark, Copy, Pencil, Trash2 } from "lucide-react";
import {
  rateVersion,
  addComment,
  editComment,
  deleteComment,
  toggleSaveRecipe,
  copyRecipeVersion,
} from "@/lib/actions/recipes";

export default function RecipeCommunity({
  versionId,
  dishId,
  dishTitle,
  initialSaved = false,
  ratings = [],
  comments = [],
  isSignedIn = false,
  currentUserId = null,
  isAdmin = false,
}) {
  const existingRating = currentUserId
    ? ratings.find((r) => r.user_id === currentUserId)?.stars || 0
    : 0;
  const [stars, setStars] = useState(existingRating);
  const [saved, setSaved] = useState(initialSaved);
  const [savingBusy, setSavingBusy] = useState(false);
  const [copyingBusy, setCopyingBusy] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const avgRating =
    ratings.length > 0
      ? (ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length).toFixed(1)
      : "No ratings";

  async function handleRate(val) {
    setError("");
    setMessage("");
    setStars(val);
    const res = await rateVersion(versionId, dishId, val);
    if (res?.error) setError(res.error);
    else setMessage("Rating saved.");
  }

  async function handleSave() {
    setError("");
    setMessage("");
    setSavingBusy(true);
    const res = await toggleSaveRecipe(versionId, dishId, saved);
    setSavingBusy(false);
    if (res?.error) {
      setError(res.error);
    } else {
      const next = !saved;
      setSaved(next);
      setMessage(next ? "Saved to your list." : "Removed from saved.");
    }
  }

  async function handleCopy() {
    setError("");
    setMessage("");
    setCopyingBusy(true);
    const res = await copyRecipeVersion(versionId, dishTitle);
    setCopyingBusy(false);
    if (res?.error) setError(res.error);
  }

  async function handleComment(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    const res = await addComment(versionId, dishId, commentText);
    if (res?.error) setError(res.error);
    else {
      setCommentText("");
      setMessage("Comment posted.");
    }
  }

  async function handleEditSave(commentId) {
    setError("");
    setMessage("");
    const res = await editComment(commentId, dishId, editText);
    if (res?.error) setError(res.error);
    else {
      setEditingId(null);
      setEditText("");
      setMessage("Comment updated.");
    }
  }

  async function handleDelete(commentId) {
    setError("");
    setMessage("");
    const res = await deleteComment(commentId, dishId);
    if (res?.error) setError(res.error);
    else setMessage("Comment deleted.");
  }

  return (
    <div className="space-y-6">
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

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between rounded-xl border border-stone-200 bg-white p-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-stone-900">
              Average: {avgRating} ({ratings.length})
            </span>
            {isSignedIn && (
              <div className="flex items-center gap-1" role="group" aria-label="Rate this recipe">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleRate(n)}
                    aria-label={`Rate ${n} stars`}
                    className="p-0.5 text-amber-500 hover:scale-110"
                  >
                    <Star
                      className={`h-5 w-5 ${n <= stars ? "fill-amber-400" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          {ratings.length > 0 && (
            <p className="text-xs text-stone-500 break-words">
              Rated by:{" "}
              {ratings
                .map((r) => r.profiles?.display_name || "Deleted user")
                .join(", ")}
            </p>
          )}
        </div>

        {isSignedIn && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={savingBusy}
              onClick={handleSave}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium disabled:opacity-60 ${
                saved
                  ? "border-orange-300 bg-orange-50 text-orange-700"
                  : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              <Bookmark className={`h-4 w-4 ${saved ? "fill-orange-500" : ""}`} aria-hidden="true" />
              {savingBusy ? "Saving..." : saved ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              disabled={copyingBusy}
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-60"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              {copyingBusy ? "Copying..." : "Copy recipe"}
            </button>
          </div>
        )}
      </div>

      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-stone-900">
          Comments ({comments.length})
        </h2>

        {isSignedIn && (
          <form onSubmit={handleComment} className="space-y-2">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              rows={2}
              placeholder="Share a tip or review..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-stone-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-stone-800"
            >
              Post comment
            </button>
          </form>
        )}

        <div className="space-y-3">
          {comments.map((c) => {
            const canManage = isAdmin || (currentUserId && c.user_id === currentUserId);
            const isEditing = editingId === c.id;
            return (
              <div key={c.id} className="rounded-lg border border-stone-100 bg-stone-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-stone-700">
                    {c.profiles?.display_name || "Deleted user"}
                  </div>
                  {canManage && !isEditing && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(c.id);
                          setEditText(c.body);
                        }}
                        aria-label="Edit comment"
                        className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        aria-label="Delete comment"
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-2 space-y-2">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditSave(c.id)}
                        className="rounded-md bg-orange-600 px-3 py-1 text-xs font-medium text-white hover:bg-orange-700"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditText("");
                        }}
                        className="rounded-md border border-stone-300 bg-white px-3 py-1 text-xs text-stone-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-stone-800">{c.body}</p>
                )}
              </div>
            );
          })}
          {comments.length === 0 && (
            <p className="text-sm text-stone-500">No comments yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
