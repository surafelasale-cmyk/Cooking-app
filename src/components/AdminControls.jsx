"use client";

import { useState } from "react";
import {
  approveRegistration,
  createInviteLink,
  toggleInviteLink,
} from "@/lib/actions/account";

export default function AdminControls({ pending = [], inviteLinks = [] }) {
  const [label, setLabel] = useState("Friends Invite");
  const [newToken, setNewToken] = useState("");
  const [error, setError] = useState("");

  async function handleDecision(reqId, userId, decision) {
    setError("");
    const res = await approveRegistration(reqId, userId, decision);
    if (res?.error) setError(res.error);
  }

  async function handleCreateInvite(e) {
    e.preventDefault();
    setError("");
    const res = await createInviteLink(label);
    if (res?.error) setError(res.error);
    else if (res?.token) setNewToken(res.token);
  }

  async function handleToggle(id, nextActive) {
    setError("");
    const res = await toggleInviteLink(id, nextActive);
    if (res?.error) setError(res.error);
  }

  return (
    <div className="space-y-8">
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Pending approvals */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-semibold text-stone-900">
          Pending registrations ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <p className="text-sm text-stone-500">No pending requests.</p>
        ) : (
          <div className="space-y-2">
            {pending.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 p-3"
              >
                <div>
                  <div className="text-sm font-semibold text-stone-900">
                    {req.profiles?.display_name || "New user"}
                  </div>
                  <div className="text-xs text-stone-500">
                    Requested {new Date(req.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleDecision(req.id, req.user_id, "approve")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(req.id, req.user_id, "reject")}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Invite links */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <h2 className="text-lg font-semibold text-stone-900">Invite links</h2>
        <form onSubmit={handleCreateInvite} className="flex flex-wrap gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
          >
            Generate new invite token
          </button>
        </form>

        {newToken && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Copy this token now (it is stored hashed):{" "}
            <code className="font-mono font-bold">{newToken}</code>
          </div>
        )}

        <div className="space-y-2">
          {inviteLinks.map((link) => (
            <div
              key={link.id}
              className="flex items-center justify-between rounded-lg border border-stone-200 p-3 text-sm"
            >
              <div>
                <span className="font-medium text-stone-900">{link.label || "Invite"}</span>
                <span className="ml-2 text-xs text-stone-500">
                  {link.is_active ? "Active" : "Disabled"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggle(link.id, !link.is_active)}
                className="rounded border border-stone-300 px-3 py-1 text-xs hover:bg-stone-50"
              >
                {link.is_active ? "Disable" : "Enable"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
