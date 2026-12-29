"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

export function FooterGroup({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const linksId = useId();
  return <nav id={id} className="footer-group" aria-label={title}>
    <h2>
      <span>{title}</span>
      <button type="button" aria-expanded={open} aria-controls={linksId} onClick={() => setOpen(!open)}>
        {title}<ChevronDown size={17} strokeWidth={1.6} aria-hidden />
      </button>
    </h2>
    <div className="footer-links" id={linksId}>{children}</div>
  </nav>;
}
