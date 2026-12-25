"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { safeEqual } from "../teaching/auth";
import { memberPassword, memberToken, MEMBER_COOKIE } from "./auth";

export async function unlockMember(formData) {
  const input = String(formData.get("password") || "");
  const pw = memberPassword();
  if (pw && safeEqual(input, pw)) {
    cookies().set(MEMBER_COOKIE, memberToken(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/member",
      maxAge: 60 * 60 * 24 * 30,
    });
    redirect("/member");
  }
  await new Promise((r) => setTimeout(r, 1200)); // 総当たりを遅らせる
  redirect("/member?e=1");
}
