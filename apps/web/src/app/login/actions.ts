"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/login?error=Enter%20a%20valid%20email%20address.");
  }

  if (password.length < 10 || password.length > 128) {
    redirect("/login?error=Password%20must%20be%2010%E2%80%93128%20characters.");
  }

  return { email, password };
}

export async function signIn(formData: FormData) {
  const { email, password } = readCredentials(formData);
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect("/login?error=Unable%20to%20sign%20in.%20Check%20your%20details%20and%20try%20again.");
  }

  redirect("/dashboard");
}

export async function signUp(formData: FormData) {
  const { email, password } = readCredentials(formData);
  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: new URL("/auth/callback", siteUrl).toString(),
    },
  });

  if (error) {
    redirect("/login?error=Unable%20to%20create%20your%20account.%20Please%20try%20again.");
  }

  if (data.session) {
    redirect("/dashboard");
  }

  redirect("/login?message=Check%20your%20email%20to%20confirm%20your%20account.");
}
