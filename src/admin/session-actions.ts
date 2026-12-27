"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { checkAdminCredentials, clearAdminSession, setAdminSession } from "./access";

const credentials = z.object({
  username: z.string().min(1).max(256),
  password: z.string().min(1).max(1024),
});

export async function signInAdmin(_state: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const result = credentials.safeParse({ username: formData.get("username"), password: formData.get("password") });
  if (!result.success || !checkAdminCredentials(result.data.username, result.data.password)) {
    return { error: "Identifiant ou mot de passe incorrect." };
  }
  await setAdminSession();
  redirect("/admin");
}

export async function signOutAdmin() {
  await clearAdminSession();
  redirect("/admin");
}
