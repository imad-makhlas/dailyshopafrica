"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signInAdmin } from "./session-actions";

export function AdminSignIn() {
  const [state, action, pending] = useActionState(signInAdmin, {});
  const [showPassword, setShowPassword] = useState(false);

  return <main className="admin-signin" lang="fr">
    <section className="admin-signin-card" aria-labelledby="admin-signin-title">
      <header className="admin-signin-header">
        <p className="admin-signin-brand">
          <span className="admin-signin-mark"><LockKeyhole size={19} aria-hidden="true" /></span>
          DailyShop Africa
        </p>
        <h1 id="admin-signin-title">Connexion à l’administration</h1>
      </header>
      <form action={action} className="admin-signin-form" aria-busy={pending}>
        <div className="admin-signin-field">
          <label htmlFor="admin-username">Identifiant</label>
          <div className="admin-signin-control">
            <UserRound size={17} aria-hidden="true" />
            <input id="admin-username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={256} />
          </div>
        </div>
        <div className="admin-signin-field">
          <label htmlFor="admin-password">Mot de passe</label>
          <div className="admin-signin-control">
            <LockKeyhole size={17} aria-hidden="true" />
            <input id="admin-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required maxLength={1024} />
            <button className="admin-signin-reveal" type="button"
              aria-controls="admin-password" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <Button type="submit" disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
          <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>
      <footer className="admin-signin-footer">
        <Link href="/"><ArrowLeft size={15} aria-hidden="true" /> Retour à la boutique</Link>
      </footer>
    </section>
  </main>;
}
