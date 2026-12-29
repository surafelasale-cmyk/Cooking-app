import Link from "next/link";
import { Search, Sparkles, PlusCircle } from "lucide-react";

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-10">
        <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
          Cook smarter with what you have
        </h1>
        <p className="mt-3 max-w-2xl text-stone-600">
          Publish recipes, create versions of dishes, match ingredients you
          already own, and keep a record of everything you cook.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-500"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Explore recipes
          </Link>
          <Link
            href="/assistant"
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Open cooking assistant
          </Link>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Create a dish
          </Link>
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            title: "Categories",
            text: "Browse dishes by category once Milestone 4 & 6 are complete.",
          },
          {
            title: "Recently Added & Popular",
            text: "Top-rated and newly published versions will appear here.",
          },
          {
            title: "Saved & My Recipes",
            text: "Sign in (Milestone 2–3) to see your saved recipes and dishes.",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-stone-200 bg-white p-6"
          >
            <h2 className="text-base font-semibold text-stone-900">
              {card.title}
            </h2>
            <p className="mt-2 text-sm text-stone-600">{card.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
