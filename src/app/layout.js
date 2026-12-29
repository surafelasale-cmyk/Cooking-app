import "./globals.css";
import Navbar from "@/components/Navbar";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Cooking App — Recipes & Smart Cooking Assistant",
  description:
    "Publish recipes, create versions, find out what you can cook with what you have, and track your cooking history.",
};

export default async function RootLayout({ children }) {
  let userProfile = null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, display_name, role, status")
        .eq("id", user.id)
        .single();
      if (profileError) {
        console.error("Layout profile fetch error:", profileError.message);
      }
      userProfile = profile || null;
    }
  } catch {
    userProfile = null;
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-stone-50 text-stone-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-orange-600 focus:px-4 focus:py-2 focus:text-white focus:outline-none"
        >
          Skip to main content
        </a>

        <Navbar userProfile={userProfile} />

        {userProfile?.status === "pending" && (
          <div
            role="status"
            className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900"
          >
            Your account is <strong>pending approval</strong> by the Super Admin. You can browse public recipes in the meantime.
          </div>
        )}

        <main
          id="main-content"
          className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
        >
          {children}
        </main>

        <footer className="border-t border-stone-200 bg-white py-6 text-center text-sm text-stone-500">
          <div className="mx-auto max-w-6xl px-4">
            Cooking App · Built privately with Next.js, JavaScript &amp; Supabase
          </div>
        </footer>
      </body>
    </html>
  );
}
