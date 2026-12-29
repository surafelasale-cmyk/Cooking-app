import { cookies } from "next/headers";
import en from "@/i18n/en.json";
import am from "@/i18n/am.json";

const MESSAGES = { en, am };

export async function getLocale() {
  try {
    const cookieStore = await cookies();
    const val = cookieStore.get("locale")?.value;
    return val === "am" ? "am" : "en";
  } catch {
    return "en";
  }
}

export function getMessages(locale = "en") {
  return MESSAGES[locale] || MESSAGES.en;
}
