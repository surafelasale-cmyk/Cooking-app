"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X, ChefHat } from "lucide-react";
import { signOut } from "@/lib/actions/account";
import LanguageToggle from "@/components/LanguageToggle";
import ThemeToggle from "@/components/ThemeToggle";

const NAV_LINKS = [
  { href: "/", key: "home", fallback: "Home" },
  { href: "/explore", key: "explore", fallback: "Explore" },
  { href: "/assistant", key: "assistant", fallback: "Assistant" },
  { href: "/create", key: "create", fallback: "Create" },
  { href: "/saved", key: "saved", fallback: "Saved" },
  { href: "/history", key: "history", fallback: "History" },
  { href: "/settings", key: "settings", fallback: "Settings" },
  { href: "/admin", key: "admin", fallback: "Admin" },
];

export default function Navbar({
  userProfile = null,
  locale = "en",
  navLabels = {},
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#2A2A25] bg-[#121210]/90 backdrop-blur-md">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 font-editorial text-lg font-semibold tracking-tight text-[#F4F4F0] hover:text-[#D4A373] transition-colors focus:outline-none focus:ring-2 focus:ring-[#C86D51] rounded-md px-1"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C86D51]/20 border border-[#C86D51]/40">
            <ChefHat className="h-4 w-4 text-[#E5987E]" aria-hidden="true" />
          </span>
          <span>Cooking App</span>
        </Link>

        {/* Desktop links (lg+ so tablets get the clean drawer without wrapping) */}
        <div className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            if (link.href === "/admin" && userProfile?.role !== "super_admin") {
              return null;
            }
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-xs font-medium tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-[#C86D51] ${
                  active
                    ? "bg-[#C86D51]/20 text-[#F4F4F0] border border-[#C86D51]/40"
                    : "text-[#9E9E96] hover:bg-[#22221E] hover:text-[#F4F4F0]"
                }`}
              >
                {navLabels[link.key] || link.fallback}
              </Link>
            );
          })}

          <div className="ml-2 flex items-center gap-1.5">
            <ThemeToggle compact />
            <LanguageToggle locale={locale} compact />
          </div>

          {userProfile ? (
            <div className="ml-2 flex items-center gap-2 border-l border-[#2A2A25] pl-3">
              <Link
                href={userProfile.id ? `/profile/${userProfile.id}` : "/settings"}
                className="text-xs font-medium text-[#D4A373] hover:text-[#F4F4F0] px-1.5 transition-colors"
              >
                {userProfile.display_name}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-full border border-[#30302A] bg-[#1A1A17] px-3 py-1.5 text-xs font-medium text-[#E6E6DE] hover:border-[#C86D51]/60 hover:text-[#F4F4F0] transition-colors"
              >
                {navLabels.signOut || "Sign out"}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="ml-2 rounded-full bg-[#C86D51] px-4 py-1.5 text-xs font-semibold tracking-wide text-[#121210] hover:bg-[#D4A373] transition-colors focus:outline-none focus:ring-2 focus:ring-[#D4A373]"
            >
              {navLabels.signIn || "Sign in"}
            </Link>
          )}
        </div>

        {/* Mobile & tablet controls */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <ThemeToggle compact />
          <LanguageToggle locale={locale} compact />
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="rounded-md p-2 text-[#9E9E96] hover:bg-[#22221E] hover:text-[#F4F4F0] focus:outline-none focus:ring-2 focus:ring-[#C86D51]"
          >
            {menuOpen ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Menu className="h-6 w-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile & tablet drawer */}
      {menuOpen && (
        <div
          id="mobile-nav-menu"
          className="lg:hidden border-t border-[#2A2A25] bg-[#151512] px-4 py-3 space-y-1 shadow-xl"
        >
          {NAV_LINKS.map((link) => {
            if (link.href === "/admin" && userProfile?.role !== "super_admin") {
              return null;
            }
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                  active
                    ? "bg-[#C86D51]/20 text-[#F4F4F0] border border-[#C86D51]/40"
                    : "text-[#C9C9BE] hover:bg-[#22221E]"
                }`}
              >
                {navLabels[link.key] || link.fallback}
              </Link>
            );
          })}
          {userProfile ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-2 block w-full rounded-full border border-[#30302A] bg-[#1A1A17] px-3 py-2 text-center text-sm font-medium text-[#F4F4F0] hover:border-[#C86D51]"
            >
              {navLabels.signOut || "Sign out"} ({userProfile.display_name})
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="mt-2 block rounded-full bg-[#C86D51] px-3 py-2 text-center text-sm font-semibold text-[#121210] hover:bg-[#D4A373]"
            >
              {navLabels.signIn || "Sign in"}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
