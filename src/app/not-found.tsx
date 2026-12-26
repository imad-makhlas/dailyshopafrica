import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return <main className="container-shell content-page">
    <p className="eyebrow">Page introuvable</p>
    <h1>Cette page est indisponible.</h1>
    <Link className={buttonClass()} href="/ci">Retour à la boutique</Link>
  </main>;
}
