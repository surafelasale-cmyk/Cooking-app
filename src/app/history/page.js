import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SectionHero from "@/components/SectionHero";
import { EmptyState } from "@/components/States";
import { IMAGES } from "@/lib/images";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <SectionHero
          image={IMAGES.history}
          alt="Moody chocolate dessert on dark plate"
          eyebrow="Cooking Journal"
          accentColor="text-[#E5987E]"
          title="Cooking History"
          description="Record what you cooked, servings prepared, notes, and the exact recipe revision."
        />
        <EmptyState
          title="Sign in required"
          description="Sign in to track your completed cooking sessions."
          action={
            <Link
              href="/login"
              className="rounded-full bg-[#C86D51] px-5 py-2 text-sm font-semibold text-[#121210] hover:bg-[#D4A373]"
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
      <SectionHero
        image={IMAGES.history}
        alt="Moody chocolate dessert on dark plate"
        eyebrow="Cooking Journal"
        accentColor="text-[#E5987E]"
        title="Cooking History"
        description="Every finished session pinned to the exact recipe revision you cooked."
      />
      {sessions?.length ? (
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="rounded-xl border border-[#2A2A25] bg-[#1A1A17] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/recipes/${s.recipe_versions?.dishes?.id}`}
                  className="font-editorial text-lg font-semibold text-[#F4F4F0] hover:text-[#E5987E]"
                >
                  {s.recipe_versions?.dishes?.title || "Deleted dish"}{" "}
                  <span className="font-sans text-xs font-normal uppercase tracking-wider text-[#D4A373]">
                    ({s.recipe_versions?.version_name})
                  </span>
                </Link>
                <span className="text-xs text-[#9E9E96]">
                  {new Date(s.cooked_at).toLocaleString()} · {s.servings} servings
                </span>
              </div>
              {s.notes && <p className="mt-2 text-sm text-[#C9C9BE]">{s.notes}</p>}
              {s.revision_id && (
                <p className="mt-1 text-[11px] text-[#77776F]">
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
