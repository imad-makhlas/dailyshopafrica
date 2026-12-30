"use client";

import { useActionState, useId, useRef } from "react";
import { Trash2 } from "lucide-react";
import { deleteAdminProduct } from "@/admin/actions";
import { buttonClass } from "@/components/ui/button";

export function ProductDelete({ slug, name }: { slug: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [state, action, pending] = useActionState(deleteAdminProduct, {});

  return <div className="admin-product-delete">
    <button type="button" className={`${buttonClass("outline")} admin-delete-trigger`} onClick={() => dialog.current?.showModal()}>
      <Trash2 size={16} aria-hidden /> Supprimer le produit
    </button>
    <dialog ref={dialog} aria-labelledby={title} aria-describedby={`${title}-description`} className="admin-delete-dialog"
      onCancel={(event) => { if (pending) event.preventDefault(); }}>
      <form action={action}>
        <input type="hidden" name="slug" value={slug} />
        <h4 id={title}>Supprimer {name} ?</h4>
        <p id={`${title}-description`}>La fiche, ses offres, ses campagnes et ses anciennes commandes de test seront supprimées définitivement.</p>
        {state.message && <p className="admin-delete-error" role="alert">{state.message}</p>}
        <div className="admin-delete-actions">
          <button type="button" className={buttonClass("outline")} disabled={pending} onClick={() => dialog.current?.close()}>Annuler</button>
          <button type="submit" className={`${buttonClass("outline")} admin-delete-confirm`} disabled={pending}>
            {pending ? "Suppression…" : "Supprimer définitivement"}
          </button>
        </div>
      </form>
    </dialog>
  </div>;
}
