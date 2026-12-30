"use client";

import { ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { normalizeSearch, searchTerms } from "@/domain/catalog";

type Option = { value: string; label: string };

function matchingOptions(options: Option[], query: string) {
  const terms = searchTerms(query);
  return options.filter(({ value, label }) => {
    const searchable = normalizeSearch(`${label} ${value}`).replace(/[’']/g, " ");
    return terms.every((term) => searchable.includes(term.replace(/[’']/g, " ")));
  });
}

function AdminSearch({ label, query, onChange, onEnter }: {
  label: string; query: string; onChange: (query: string) => void; onEnter?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return <div className="admin-search">
    <Search size={17} aria-hidden />
    <input ref={input} type="search" autoComplete="off" aria-label={label} placeholder={label}
      value={query} onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onEnter?.();
        }
      }} />
    {query && <button type="button" aria-label="Effacer la recherche" onClick={() => {
      onChange("");
      input.current?.focus();
    }}><X size={15} aria-hidden /></button>}
  </div>;
}

export function AdminCountryPicker({ name, label, options, value, onChange }: {
  name: string; label: string; options: Option[]; value: string; onChange: (value: string) => void;
}) {
  const [query, setQuery] = useState("");
  const select = useRef<HTMLSelectElement>(null);
  const normalized = normalizeSearch(query.trim());
  const codes = options.filter((option) => option.value !== "");
  const exact = normalized.length === 2 && codes.find((option) => option.value === normalized);
  const matches = exact ? [exact] : matchingOptions(codes, query);
  const current = codes.find((option) => option.value === value);
  const visible = current && !matches.includes(current) ? [current, ...matches] : matches;
  function choose(code: string) {
    onChange(code);
    setQuery("");
  }

  return <div className="admin-country-picker admin-field-wide">
    <AdminSearch label="Rechercher un pays" query={query} onChange={setQuery}
      onEnter={() => {
        if (normalized && matches.length === 1) choose(matches[0].value);
        else select.current?.focus();
      }} />
    <label className="field">
      {label}
      <select ref={select} name={name} value={value} required
        size={normalized && matches.length ? Math.min(6, Math.max(2, visible.length + Number(!current))) : undefined}
        onChange={(event) => choose(event.target.value)}>
        <option value="" disabled>{codes.length ? "Choisir un pays" : "Tous les pays sont configurés"}</option>
        {visible.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
    {normalized && matches.length === 0 && <p className="admin-search-empty" aria-live="polite">Aucun pays trouvé.</p>}
  </div>;
}

export function AdminRecordList({ records, sectionUrl, sectionLabel, selected, searchLabel, showCode = false }: {
  records: Option[]; sectionUrl: string; sectionLabel: string; selected?: string; searchLabel: string; showCode?: boolean;
}) {
  const [query, setQuery] = useState("");
  const matches = matchingOptions(records, query);

  return <section className="admin-panel admin-records">
    <div className="admin-panel-heading">
      <h3>{showCode ? "Pays configurés" : "Enregistrements"}</h3>
      {records.length > 0 && <AdminSearch label={searchLabel} query={query} onChange={setQuery} />}
    </div>
    {matches.length > 0 ? <nav aria-label={`Liste des éléments, ${sectionLabel}`}>
      {matches.map(({ value, label }) => <Link key={value} href={`${sectionUrl}&id=${encodeURIComponent(value)}`}
        aria-current={value === selected ? "page" : undefined}>
        <span>{label}</span>
        {showCode && <span className="admin-record-code">{value.toUpperCase()}</span>}
        <ChevronRight size={15} aria-hidden />
      </Link>)}
    </nav> : <p className="admin-search-empty" aria-live="polite">
      {records.length ? "Aucun résultat pour cette recherche." : "Aucun élément enregistré."}
    </p>}
  </section>;
}
