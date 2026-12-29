import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/States";

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-stone-900">Cooking History</h1>
        <EmptyState
          title="Sign in required"
          description="Sign in to save completed cooking sessions with servings, notes, and exact recipe revisions."
          action={
            <Link
              href="/login"
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white"
            >
              Sign in
            </Link>
          }
        />
      </div>
    );
  }

  const { data: sessions } = await supabase
    .from("cooking_sessions")
    .select(
      "id, servings, notes, cooked_at, revision_id, recipe_versions(id, version_name, dishes(id, title))"
    )
    .eq("user_id", user.id)
    .order("cooked_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Cooking History</h1>
      {sessions?.length ? (
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/recipes/${s.recipe_versions?.dishes?.id}`}
                  className="font-semibold text-stone-900 hover:text-orange-600"
                >
                  {s.recipe_versions?.dishes?.title || "Deleted dish"}{" "}
                  <span className="text-sm font-normal text-stone-500">
                    ({s.recipe_versions?.version_name})
                  </span>
                </Link>
                <span className="text-xs text-stone-500">
                  {new Date(s.cooked_at).toLocaleString()} · {s.servings} servings
                </span>
              </div>
              {s.notes && <p className="mt-2 text-sm text-stone-700">{s.notes}</p>}
              {s.revision_id && (
                <p className="mt-1 text-[11px] text-stone-400">
                  Pinned to revision: {s.revision_id}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No cooking sessions yet"
          description="Finish a recipe in Cooking Mode to log it here."
        />
      )}
    </div>
  );
}
