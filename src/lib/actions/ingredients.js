"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

const ingredientSchema = z.object({
  canonicalName: z.string().trim().min(2).max(80),
  defaultUnit: z.string().trim().min(1).max(20).default("g"),
  densityGPerMl: z.string().optional(),
  avgPieceWeightG: z.string().optional(),
  allergenTags: z.string().optional(),
  aliases: z.string().optional(),
});

export async function addIngredient(formData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to add ingredients." };

  const parsed = ingredientSchema.safeParse({
    canonicalName: formData.get("canonicalName"),
    defaultUnit: formData.get("defaultUnit") || "g",
    densityGPerMl: formData.get("densityGPerMl") || "",
    avgPieceWeightG: formData.get("avgPieceWeightG") || "",
    allergenTags: formData.get("allergenTags") || "",
    aliases: formData.get("aliases") || "",
  });

  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const name = parsed.data.canonicalName.toLowerCase();

  // Block exact duplicates (case-insensitive)
  const { data: existing } = await supabase
    .from("ingredients")
    .select("id, canonical_name")
    .ilike("canonical_name", name)
    .maybeSingle();

  if (existing) {
    return { error: `"${existing.canonical_name}" already exists.` };
  }

  const allergenTags = parsed.data.allergenTags
    ? parsed.data.allergenTags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    : [];

  const { data: inserted, error } = await supabase
    .from("ingredients")
    .insert({
      canonical_name: parsed.data.canonicalName,
      default_unit: parsed.data.defaultUnit,
      density_g_per_ml: parsed.data.densityGPerMl
        ? Number(parsed.data.densityGPerMl)
        : null,
      avg_piece_weight_g: parsed.data.avgPieceWeightG
        ? Number(parsed.data.avgPieceWeightG)
        : null,
      allergen_tags: allergenTags,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  const aliasList = parsed.data.aliases
    ? parsed.data.aliases
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean)
    : [];

  if (aliasList.length > 0) {
    const { error: aliasErr } = await supabase.from("ingredient_aliases").insert(
      aliasList.map((alias) => ({
        ingredient_id: inserted.id,
        alias,
      }))
    );
    if (aliasErr) {
      return { error: `Ingredient added, but failed to save aliases: ${aliasErr.message}` };
    }
  }

  revalidatePath("/ingredients");
  revalidatePath("/create");
  return { success: true, ingredient: inserted };
}
