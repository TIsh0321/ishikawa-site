"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { passwordFor, tokenFor, safeEqual, cookieName } from "../auth";

export async function unlock(slug, formData) {
  const input = String(formData.get("password") || "");
  const pw = passwordFor(slug);
  if (pw && safeEqual(input, pw)) {
    cookies().set(cookieName(slug), tokenFor(slug), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: `/teaching/${slug}`,
      maxAge: 60 * 60 * 24 * 30,
    });
    redirect(`/teaching/${slug}`);
  }
  await new Promise((r) => setTimeout(r, 1200)); // 総当たりを遅らせる
  redirect(`/teaching/${slug}?e=1`);
}
