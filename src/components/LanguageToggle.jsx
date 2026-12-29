"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { setLocale } from "@/lib/actions/locale";

export default function LanguageToggle({ locale = "en", compact = false }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleToggle() {
    const next = locale === "am" ? "en" : "am";
    setBusy(true);
    await setLocale(next);
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      aria-label={locale === "am" ? "Switch language to English" : "Switch language to Amharic"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D4A373]/40 bg-[#1A1A17]/85 font-semibold text-[#E6C39C] backdrop-blur-sm transition-colors hover:border-[#D4A373] hover:bg-[#D4A373]/20 disabled:opacity-60 ${
        compact ? "px-3 py-1 text-[11px]" : "px-4 py-2 text-xs tracking-wide"
      }`}
    >
      <Globe className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden="true" />
      <span>{locale === "am" ? "English" : "አማርኛ"}</span>
    </button>
  );
}
