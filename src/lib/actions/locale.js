"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function setLocale(lang) {
  const safeLang = lang === "am" ? "am" : "en";
  const cookieStore = await cookies();
  cookieStore.set("locale", safeLang, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
  return { locale: safeLang };
}
