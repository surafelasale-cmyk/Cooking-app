import "./globals.css";
import { Inter, Playfair_Display } from "next/font/google";
import Navbar from "@/components/Navbar";
import { createClient } from "@/lib/supabase/server";
import { getLocale, getMessages } from "@/lib/i18n";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata = {
  title: "Cooking App — Recipes & Smart Cooking Assistant",
  description:
    "Publish recipes, create versions, find out what you can cook with what you have, and track your cooking history.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }) {
  const locale = await getLocale();
  const messages = getMessages(locale);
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
    <html
      lang={locale}
      className={`${inter.variable} ${playfair.variable} dark`}
      suppressHydrationWarning
    >
      <body className="dark-editorial min-h-screen flex flex-col overflow-x-hidden bg-[#121210] text-[#F4F4F0] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[#C86D51] focus:px-4 focus:py-2 focus:text-[#121210] focus:font-semibold focus:outline-none"
        >
          Skip to main content
        </a>

        <Navbar userProfile={userProfile} locale={locale} navLabels={messages.nav} />

        {userProfile?.status === "pending" && (
          <div
            role="status"
            className="border-b border-[#D4A373]/30 bg-[#D4A373]/10 px-4 py-2 text-center text-xs text-[#E6C39C]"
          >
            {messages.home.pendingBanner}
          </div>
        )}

        <main
          id="main-content"
          className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
        >
          {children}
        </main>

        <footer className="border-t border-[#2A2A25] bg-[#151512] py-6 text-center text-xs tracking-wide uppercase text-[#9E9E96]">
          <div className="mx-auto max-w-6xl px-4">
            {messages.app.name} · {messages.app.tagline}
          </div>
        </footer>
      </body>
    </html>
  );
}
