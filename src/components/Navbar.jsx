"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X, ChefHat } from "lucide-react";
import { signOut } from "@/lib/actions/account";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/assistant", label: "Assistant" },
  { href: "/create", label: "Create" },
  { href: "/saved", label: "Saved" },
  { href: "/history", label: "History" },
  { href: "/settings", label: "Settings" },
  { href: "/admin", label: "Admin" },
];

export default function Navbar({ userProfile = null }) {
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
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-stone-900 hover:text-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 rounded-md px-1"
        >
          <ChefHat className="h-6 w-6 text-orange-600" aria-hidden="true" />
          <span>Cooking App</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-1">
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
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 ${
                  active
                    ? "bg-orange-50 text-orange-700"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}

          {userProfile ? (
            <div className="ml-2 flex items-center gap-2">
              <Link
                href={userProfile.id ? `/profile/${userProfile.id}` : "/settings"}
                className="text-sm font-medium text-stone-700 hover:text-orange-600 px-2"
              >
                {userProfile.display_name}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="ml-2 rounded-lg bg-orange-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              Sign in
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="md:hidden rounded-md p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          {menuOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </nav>

      {/* Mobile links */}
      {menuOpen && (
        <div
          id="mobile-nav-menu"
          className="md:hidden border-t border-stone-200 bg-white px-4 py-3 space-y-1"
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
                className={`block rounded-md px-3 py-2 text-sm font-medium ${
                  active
                    ? "bg-orange-50 text-orange-700"
                    : "text-stone-700 hover:bg-stone-100"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          {userProfile ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-center text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Sign out ({userProfile.display_name})
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="mt-2 block rounded-lg bg-orange-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-orange-700"
            >
              Sign in
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
