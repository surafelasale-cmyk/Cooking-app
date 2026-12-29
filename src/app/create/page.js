import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CreateDishForm from "@/components/CreateDishForm";
import { EmptyState } from "@/components/States";

export default async function CreatePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-stone-900">Create a Dish</h1>
        <EmptyState
          title="Sign in required"
          description="Only approved users can create dishes and recipe versions."
          action={
            <Link
              href="/login"
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
            >
              Sign in
            </Link>
          }
        />
      </div>
    );
  }

  const [{ data: categories }, { data: ingredients }] = await Promise.all([
    supabase.from("categories").select("id, name").order("name"),
    supabase
      .from("ingredients")
      .select("id, canonical_name, default_unit")
      .order("canonical_name"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Create a Dish</h1>
        <p className="mt-1 text-sm text-stone-600">
          Create the main dish and publish its first version with an automatic revision snapshot.
        </p>
      </div>
      <CreateDishForm categories={categories || []} ingredients={ingredients || []} />
    </div>
  );
}
