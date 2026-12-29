"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { extractYouTubeId } from "@/lib/youtube";

function parseAmount(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  // Mixed fraction like "1 1/2"
  const mixed = s.match(/^(\d+(?:\.\d+)?)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const denom = Number(mixed[3]);
    return denom ? Number(mixed[1]) + Number(mixed[2]) / denom : null;
  }
  // Simple fraction like "1/4"
  const frac = s.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (frac) {
    const denom = Number(frac[2]);
    return denom ? Number(frac[1]) / denom : null;
  }
  const num = Number(s);
  return Number.isFinite(num) ? num : null;
}

function validateUnit(raw) {
  const unit = String(raw || "").trim();
  if (!unit) return "g";
  if (/\d/.test(unit)) {
    return null;
  }
  return unit;
}

function slugify(text) {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6)
  );
}

export async function createDishWithVersion(formData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to create a dish." };

  const title = (formData.get("title") || "").trim();
  const description = (formData.get("description") || "").trim();
  const categoryId = formData.get("categoryId") || null;
  const youtubeUrlRaw = (formData.get("youtubeUrl") || "").trim();
  if (youtubeUrlRaw && !extractYouTubeId(youtubeUrlRaw)) {
    return { error: "Enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or /shorts/...)." };
  }
  const versionName = (formData.get("versionName") || "Classic").trim();
  const servings = Number(formData.get("servings") || 4);
  const prepTimeMin = Number(formData.get("prepTimeMin") || 0);
  const cookTimeMin = Number(formData.get("cookTimeMin") || 0);
  const difficulty = formData.get("difficulty") || "easy";
  const stepsRaw = (formData.get("steps") || "").trim();
  const ingredientsJson = formData.get("ingredientsJson") || "[]";

  if (title.length < 2) return { error: "Enter a dish name." };
  if (versionName.length < 1) return { error: "Enter a version name." };

  let ingredientsList = [];
  try {
    ingredientsList = JSON.parse(ingredientsJson);
  } catch {
    return { error: "Invalid ingredients list." };
  }

  // Validate units BEFORE creating the dish so invalid input never leaves an orphan row
  for (const item of ingredientsList) {
    if (item.unit && /\d/.test(String(item.unit))) {
      return {
        error: `Invalid unit "${item.unit}" — units cannot contain numbers (use g, kg, ml, L, tsp, tbsp, cup, piece, slice, pinch).`,
      };
    }
  }

  // 1. Create parent dish
  const { data: dish, error: dishErr } = await supabase
    .from("dishes")
    .insert({
      slug: slugify(title),
      title,
      description: description || null,
      category_id: categoryId || null,
      youtube_url: youtubeUrlRaw || null,
      author_id: user.id,
      language: "en",
    })
    .select()
    .single();

  if (dishErr) return { error: dishErr.message };

  // 2. Save shared dish ingredients
  if (ingredientsList.length > 0) {
    const { error: ingErr } = await supabase.from("dish_ingredients").insert(
      ingredientsList.map((item) => ({
        dish_id: dish.id,
        ingredient_id: item.ingredientId,
        amount: parseAmount(item.amount),
        unit: validateUnit(item.unit) || "g",
        is_optional: Boolean(item.isOptional),
        preparation: item.preparation || null,
        scaling_rule: item.scalingRule || "proportional",
        notes: item.notes || null,
      }))
    );
    if (ingErr) return { error: `Failed to save ingredients: ${ingErr.message}` };
  }

  // 3. Create first version
  const { data: version, error: verErr } = await supabase
    .from("recipe_versions")
    .insert({
      dish_id: dish.id,
      author_id: user.id,
      version_name: versionName,
      uses_shared_ingredients: true,
      uses_shared_steps: false,
      servings,
      prep_time_min: prepTimeMin,
      cook_time_min: cookTimeMin,
      difficulty,
      language: "en",
    })
    .select()
    .single();

  if (verErr) return { error: verErr.message };

  // 4. Create steps (one per non-empty line)
  const stepLines = stepsRaw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (stepLines.length > 0) {
    const { error: stepErr } = await supabase.from("recipe_steps").insert(
      stepLines.map((instruction, idx) => ({
        version_id: version.id,
        step_number: idx + 1,
        instruction,
      }))
    );
    if (stepErr) return { error: `Failed to save steps: ${stepErr.message}` };
  }

  // 5. Create initial JSONB revision snapshot
  const { data: revision, error: revErr } = await supabase
    .from("recipe_revisions")
    .insert({
      version_id: version.id,
      revision_number: 1,
      snapshot: {
        title,
        versionName,
        servings,
        prepTimeMin,
        cookTimeMin,
        difficulty,
        ingredients: ingredientsList,
        steps: stepLines,
      },
      created_by: user.id,
    })
    .select()
    .single();

  if (revErr) return { error: `Failed to save revision: ${revErr.message}` };

  if (revision) {
    await supabase
      .from("recipe_versions")
      .update({ current_revision_id: revision.id })
      .eq("id", version.id);
  }

  revalidatePath("/");
  revalidatePath("/explore");
  redirect(`/recipes/${dish.id}`);
}

export async function softDeleteDish(dishId) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in required." };

  const { error } = await supabase
    .from("dishes")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", dishId);

  if (error) return { error: error.message };
  revalidatePath("/");
  revalidatePath("/explore");
  redirect("/explore");
}

export async function updateDish(dishId, formData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in required." };

  const title = (formData.get("title") || "").trim();
  const description = (formData.get("description") || "").trim();
  const categoryId = (formData.get("categoryId") || "").trim() || null;
  const youtubeUrlRaw = (formData.get("youtubeUrl") || "").trim();
  if (youtubeUrlRaw && !extractYouTubeId(youtubeUrlRaw)) {
    return { error: "Enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or /shorts/...)." };
  }
  if (title.length < 2) return { error: "Enter a dish name." };

  const { error } = await supabase
    .from("dishes")
    .update({
      title,
      description: description || null,
      category_id: categoryId,
      youtube_url: youtubeUrlRaw || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", dishId);

  if (error) return { error: error.message };

  const removedRaw = formData.get("removedIngredientIdsJson") || "[]";
  const addedRaw = formData.get("addedIngredientsJson") || "[]";

  try {
    const removedIds = JSON.parse(removedRaw);
    if (Array.isArray(removedIds) && removedIds.length > 0) {
      await supabase
        .from("dish_ingredients")
        .delete()
        .eq("dish_id", dishId)
        .in("ingredient_id", removedIds);
    }

    const addedList = JSON.parse(addedRaw);
    if (Array.isArray(addedList) && addedList.length > 0) {
      for (const item of addedList) {
        if (item.unit && /\d/.test(String(item.unit))) {
          return { error: `Invalid unit "${item.unit}" — units cannot contain numbers.` };
        }
      }
      await supabase.from("dish_ingredients").upsert(
        addedList.map((item) => ({
          dish_id: dishId,
          ingredient_id: item.ingredientId,
          amount: parseAmount(item.amount),
          unit: validateUnit(item.unit) || "g",
          is_optional: Boolean(item.isOptional),
        })),
        { onConflict: "dish_id,ingredient_id" }
      );
    }
  } catch {
    return { error: "Dish saved, but ingredient changes could not be applied." };
  }

  revalidatePath(`/recipes/${dishId}`);
  revalidatePath("/explore");
  return { success: true };
}

export async function createVersionForDish(dishId, formData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in required." };

  const versionName = (formData.get("versionName") || "").trim();
  const servings = Number(formData.get("servings") || 4);
  const prepTimeMin = Number(formData.get("prepTimeMin") || 0);
  const cookTimeMin = Number(formData.get("cookTimeMin") || 0);
  const difficulty = formData.get("difficulty") || "easy";
  const stepsRaw = (formData.get("steps") || "").trim();
  const changesRaw = formData.get("ingredientChangesJson") || "[]";

  if (!versionName) return { error: "Enter a version name." };

  let changesList = [];
  try {
    changesList = JSON.parse(changesRaw);
  } catch {
    return { error: "Invalid ingredient changes." };
  }

  const { data: dish } = await supabase
    .from("dishes")
    .select("author_id")
    .eq("id", dishId)
    .single();

  const isOwner = dish?.author_id === user.id;

  const { data: version, error: verErr } = await supabase
    .from("recipe_versions")
    .insert({
      dish_id: dishId,
      author_id: user.id,
      version_name: versionName,
      uses_shared_ingredients: isOwner,
      uses_shared_steps: false,
      servings,
      prep_time_min: prepTimeMin,
      cook_time_min: cookTimeMin,
      difficulty,
      language: "en",
    })
    .select()
    .single();

  if (verErr) return { error: verErr.message };

  if (changesList.length > 0) {
    for (const c of changesList) {
      if (c.changeType !== "remove" && c.unit && /\d/.test(String(c.unit))) {
        return { error: `Invalid unit "${c.unit}" — units cannot contain numbers.` };
      }
    }
    const { error: chgErr } = await supabase
      .from("version_ingredient_changes")
      .insert(
        changesList.map((c) => ({
          version_id: version.id,
          ingredient_id: c.ingredientId,
          change_type: c.changeType, // "add" | "remove"
          amount: c.changeType === "remove" ? null : parseAmount(c.amount),
          unit: c.changeType === "remove" ? null : validateUnit(c.unit) || "g",
          is_optional: Boolean(c.isOptional),
        }))
      );
    if (chgErr) return { error: `Version added, but ingredient changes failed: ${chgErr.message}` };
  }

  const stepLines = stepsRaw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (stepLines.length > 0) {
    const { error: stepErr } = await supabase.from("recipe_steps").insert(
      stepLines.map((instruction, idx) => ({
        version_id: version.id,
        step_number: idx + 1,
        instruction,
      }))
    );
    if (stepErr) return { error: stepErr.message };
  }

  revalidatePath(`/recipes/${dishId}`);
  return { success: true };
}

export async function restoreDish(dishId) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in required." };

  const { error } = await supabase
    .from("dishes")
    .update({ deleted_at: null })
    .eq("id", dishId);

  if (error) return { error: error.message };
  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath(`/recipes/${dishId}`);
  return { success: true };
}

export async function rateVersion(versionId, dishId, stars) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to rate recipes." };

  const { error } = await supabase.from("ratings").upsert(
    {
      version_id: versionId,
      user_id: user.id,
      stars: Number(stars),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "version_id,user_id" }
  );

  if (error) return { error: error.message };
  revalidatePath(`/recipes/${dishId}`);
  return { success: true };
}

export async function addComment(versionId, dishId, body, parentCommentId = null) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to comment." };
  if (!body || !body.trim()) return { error: "Comment cannot be empty." };

  const { error } = await supabase.from("comments").insert({
    version_id: versionId,
    user_id: user.id,
    parent_comment_id: parentCommentId,
    body: body.trim(),
  });

  if (error) return { error: error.message };
  revalidatePath(`/recipes/${dishId}`);
  return { success: true };
}

export async function editComment(commentId, dishId, body) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to edit comments." };
  if (!body || !body.trim()) return { error: "Comment cannot be empty." };

  const { error } = await supabase
    .from("comments")
    .update({ body: body.trim(), updated_at: new Date().toISOString() })
    .eq("id", commentId);

  if (error) return { error: error.message };
  revalidatePath(`/recipes/${dishId}`);
  return { success: true };
}

export async function deleteComment(commentId, dishId) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to delete comments." };

  const { error } = await supabase
    .from("comments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", commentId);

  if (error) return { error: error.message };
  revalidatePath(`/recipes/${dishId}`);
  return { success: true };
}

export async function toggleSaveRecipe(versionId, dishId, currentlySaved) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to save recipes." };

  if (currentlySaved) {
    const { error } = await supabase
      .from("saved_recipes")
      .delete()
      .eq("user_id", user.id)
      .eq("version_id", versionId);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("saved_recipes")
      .insert({ user_id: user.id, version_id: versionId });
    if (error) return { error: error.message };
  }

  revalidatePath(`/recipes/${dishId}`);
  revalidatePath("/saved");
  return { success: true };
}

export async function copyRecipeVersion(sourceVersionId, dishTitle) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to copy recipes." };

  const { data: src } = await supabase
    .from("recipe_versions")
    .select("*")
    .eq("id", sourceVersionId)
    .single();
  if (!src) return { error: "Source recipe not found." };

  const { data: newDish, error: dErr } = await supabase
    .from("dishes")
    .insert({
      slug: slugify(`${dishTitle}-copy`),
      title: `${dishTitle} (Copy)`,
      author_id: user.id,
      language: src.language || "en",
    })
    .select()
    .single();
  if (dErr) return { error: dErr.message };

  const { data: newVer, error: vErr } = await supabase
    .from("recipe_versions")
    .insert({
      dish_id: newDish.id,
      author_id: user.id,
      version_name: src.version_name,
      uses_shared_ingredients: true,
      servings: src.servings,
      prep_time_min: src.prep_time_min,
      cook_time_min: src.cook_time_min,
      difficulty: src.difficulty,
      language: src.language || "en",
    })
    .select()
    .single();
  if (vErr) return { error: vErr.message };

  // Copy ingredients from source dish
  const { data: srcIngredients } = await supabase
    .from("dish_ingredients")
    .select("ingredient_id, amount, unit, is_optional, preparation, scaling_rule, min_amount, notes")
    .eq("dish_id", src.dish_id);

  if (srcIngredients?.length) {
    await supabase.from("dish_ingredients").insert(
      srcIngredients.map((item) => ({
        ...item,
        dish_id: newDish.id,
      }))
    );
  }

  // Copy steps from source version
  const { data: srcSteps } = await supabase
    .from("recipe_steps")
    .select("step_number, instruction, duration_min, has_timer, beginner_tip")
    .eq("version_id", sourceVersionId);

  if (srcSteps?.length) {
    await supabase.from("recipe_steps").insert(
      srcSteps.map((step) => ({
        ...step,
        version_id: newVer.id,
      }))
    );
  }

  // Create initial revision snapshot for the copied recipe
  const { data: rev } = await supabase
    .from("recipe_revisions")
    .insert({
      version_id: newVer.id,
      revision_number: 1,
      snapshot: {
        title: `${dishTitle} (Copy)`,
        versionName: src.version_name,
        copiedFromVersionId: sourceVersionId,
        ingredients: srcIngredients || [],
        steps: (srcSteps || []).map((s) => s.instruction),
      },
      created_by: user.id,
    })
    .select()
    .single();

  if (rev) {
    await supabase
      .from("recipe_versions")
      .update({ current_revision_id: rev.id })
      .eq("id", newVer.id);
  }

  await supabase.from("recipe_copies").insert({
    source_version_id: sourceVersionId,
    copied_version_id: newVer.id,
    copied_by: user.id,
  });

  revalidatePath("/explore");
  redirect(`/recipes/${newDish.id}`);
}
