"use client";

import { useActionState } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signInAdmin } from "./session-actions";

export function AdminSignIn() {
  const [state, action, pending] = useActionState(signInAdmin, {});

  return <main className="admin-signin">
    <section className="admin-signin-card" aria-labelledby="admin-signin-title">
      <p className="admin-signin-brand"><LockKeyhole size={17} aria-hidden /> DailyShop Africa</p>
      <h1 id="admin-signin-title">Connexion à l’administration</h1>
      <form action={action} className="admin-signin-form">
        <label className="field">Identifiant<input name="username" autoComplete="username" required maxLength={256} /></label>
        <label className="field">Mot de passe<input name="password" type="password" autoComplete="current-password" required maxLength={1024} /></label>
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <Button type="submit" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</Button>
      </form>
    </section>
  </main>;
}
