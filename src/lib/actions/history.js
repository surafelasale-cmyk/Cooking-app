"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveCookingSession(formData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to save cooking history." };

  const versionId = formData.get("versionId");
  const revisionId = formData.get("revisionId") || null;
  const servings = Number(formData.get("servings") || 1);
  const notes = (formData.get("notes") || "").trim();

  const { error } = await supabase.from("cooking_sessions").insert({
    user_id: user.id,
    version_id: versionId,
    revision_id: revisionId,
    servings,
    notes: notes || null,
    cooked_at: new Date().toISOString(),
  });

  if (error) return { error: error.message };

  revalidatePath("/history");
  redirect("/history");
}
