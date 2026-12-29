"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import crypto from "crypto";

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(50),
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, and underscores only.")
    .optional()
    .or(z.literal("")),
  unitSystem: z.enum(["metric", "imperial"]),
  language: z.string().trim().min(2).max(10),
});

export async function updateProfile(formData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName"),
    username: formData.get("username") || "",
    unitSystem: formData.get("unitSystem") || "metric",
    language: formData.get("language") || "en",
  });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      username: parsed.data.username || null,
      unit_system: parsed.data.unitSystem,
      language: parsed.data.language,
    })
    .eq("id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/settings");
  revalidatePath(`/profile/${user.id}`);
  return { success: true };
}

export async function approveRegistration(requestId, targetUserId, decision) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { data: me } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (!me || me.role !== "super_admin" || me.status !== "approved") {
    return { error: "Admin permission required." };
  }

  const newReqStatus = decision === "approve" ? "approved" : "rejected";
  const newProfileStatus = decision === "approve" ? "approved" : "suspended";

  const { error: reqErr } = await supabase
    .from("registration_requests")
    .update({
      status: newReqStatus,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (reqErr) return { error: reqErr.message };

  const { error: profErr } = await supabase
    .from("profiles")
    .update({ status: newProfileStatus })
    .eq("id", targetUserId);

  if (profErr) return { error: profErr.message };

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: decision === "approve" ? "approve_user" : "reject_user",
    target_type: "profile",
    target_id: targetUserId,
  });

  revalidatePath("/admin");
  return { success: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  return { success: true };
}

export async function validateInviteToken(rawToken) {
  const token = String(rawToken || "").trim();
  if (!token) return { valid: false, error: "Invite token is required." };

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("check_invite_token", {
    raw_token_hash: tokenHash,
  });

  if (error) return { valid: false, error: "Could not verify invite token." };
  if (!data) return { valid: false, error: "Invalid or disabled invite token." };
  return { valid: true };
}

export async function createInviteLink(label) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { data: me } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();
  if (!me || me.role !== "super_admin" || me.status !== "approved") {
    return { error: "Admin permission required." };
  }

  const rawToken = crypto.randomBytes(12).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  const { error } = await supabase.from("invite_links").insert({
    token_hash: tokenHash,
    label: label || "Friends Invite",
    is_active: true,
    created_by: user.id,
  });

  if (error) return { error: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "create_invite_link",
    target_type: "invite_link",
    metadata: { label: label || "Friends Invite" },
  });

  revalidatePath("/admin");
  return { success: true, token: rawToken };
}

export async function toggleInviteLink(id, isActive) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  const { data: me } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();
  if (!me || me.role !== "super_admin" || me.status !== "approved") {
    return { error: "Admin permission required." };
  }

  const { error } = await supabase
    .from("invite_links")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) return { error: error.message };

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: isActive ? "enable_invite_link" : "disable_invite_link",
    target_type: "invite_link",
    target_id: id,
  });

  revalidatePath("/admin");
  return { success: true };
}
