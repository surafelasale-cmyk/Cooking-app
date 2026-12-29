import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CreateDishForm from "@/components/CreateDishForm";
import SectionHero from "@/components/SectionHero";
import { EmptyState } from "@/components/States";
import { IMAGES } from "@/lib/images";

export const dynamic = "force-dynamic";

export default async function CreatePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <SectionHero
          image={IMAGES.create}
          alt="Gourmet dish on dark wood"
          eyebrow="Chef's Workbench"
          accentColor="text-[#E5987E]"
          title="Create a Dish"
          description="Only approved users can create dishes and publish recipe versions."
        />
        <EmptyState
          title="Sign in required"
          description="Sign in to publish dishes and build versions with friends."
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

  const [{ data: categories }, { data: ingredients }] = await Promise.all([
    supabase.from("categories").select("id, name").order("name"),
    supabase
      .from("ingredients")
      .select("id, canonical_name, default_unit")
      .order("canonical_name"),
  ]);

  return (
    <div className="space-y-6">
      <SectionHero
        image={IMAGES.create}
        alt="Gourmet burger on dark wood"
        eyebrow="Chef's Workbench"
        accentColor="text-[#E5987E]"
        title="Create a Dish"
        description="Build the main dish and publish its first version with fraction support (1/4, 1 1/2) and an automatic revision snapshot."
      />
      <CreateDishForm categories={categories || []} ingredients={ingredients || []} />
    </div>
  );
}
