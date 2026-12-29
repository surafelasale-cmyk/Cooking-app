import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CookingModeClient from "@/components/CookingModeClient";
import { EmptyState } from "@/components/States";

export default async function CookPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const requestedVersionId = sp?.version || null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: dish } = await supabase
    .from("dishes")
    .select(
      `
      id, title,
      recipe_versions(
        id, version_name, servings, current_revision_id,
        recipe_steps(id, step_number, instruction, duration_min, beginner_tip)
      )
    `
    )
    .eq("id", id)
    .is("deleted_at", null)
    .single();

  const versions = dish?.recipe_versions || [];
  const version = versions.find((v) => v.id === requestedVersionId) || versions[0];
  if (!dish || !version) {
    return (
      <EmptyState
        title="Recipe not found"
        description="Could not open cooking mode for this recipe."
        action={
          <Link href="/explore" className="text-orange-600 underline">
            Back to Explore
          </Link>
        }
      />
    );
  }

  const steps = (version.recipe_steps || []).sort(
    (a, b) => a.step_number - b.step_number
  );

  return (
    <CookingModeClient
      dish={dish}
      version={version}
      steps={steps}
      isSignedIn={Boolean(user)}
    />
  );
}
