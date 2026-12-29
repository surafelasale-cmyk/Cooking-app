import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: me } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (!me || me.role !== "super_admin" || me.status !== "approved") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const tableNames = [
    "profiles",
    "categories",
    "ingredients",
    "ingredient_aliases",
    "substitutions",
    "equipment",
    "glossary_terms",
    "dishes",
    "dish_ingredients",
    "recipe_versions",
    "version_ingredient_changes",
    "recipe_steps",
    "step_ingredients",
    "recipe_equipment",
    "recipe_images",
    "step_images",
    "recipe_revisions",
    "recipe_copies",
    "ratings",
    "comments",
    "saved_recipes",
    "cooking_sessions",
    "audit_logs",
  ];

  const results = await Promise.all(
    tableNames.map((name) => supabase.from(name).select("*"))
  );

  const payload = { exportedAt: new Date().toISOString() };
  tableNames.forEach((name, idx) => {
    payload[name] = results[idx].data || [];
  });

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="cooking-app-export-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}
