"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownUp, Check, ChevronDown, LayoutGrid } from "lucide-react";

type Choice = { value: string; label: string };

export function CatalogChoice({ name, label, defaultValue, choices }: {
  name: "category" | "sort";
  label: string;
  defaultValue: string;
  choices: Choice[];
}) {
  const [value, setValue] = useState(defaultValue);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const selected = choices.find((choice) => choice.value === value) ?? choices[0];
  const Icon = name === "category" ? LayoutGrid : ArrowDownUp;

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const menu = disclosure.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  function closeAndFocus() {
    if (disclosure.current) disclosure.current.open = false;
    trigger.current?.focus();
  }

  return <div className="field catalog-choice">
    <span>{label}</span>
    <details
      ref={disclosure}
      name="catalog-filters"
      className={`catalog-disclosure catalog-disclosure-${name}`}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          event.currentTarget.open = false;
        }
      }}
      onKeyDown={(event) => {
        if (event.currentTarget.open && (event.key === "Escape" ||
          (event.key === "Enter" && event.target instanceof HTMLInputElement))) {
          event.preventDefault();
          closeAndFocus();
        }
      }}
    >
      <summary ref={trigger} aria-label={`${label}, ${selected.label}`}>
        <Icon size={16} strokeWidth={1.65} className="catalog-choice-icon" aria-hidden />
        <span className="catalog-choice-value">{selected.label}</span>
        <ChevronDown size={15} className="catalog-choice-arrow" aria-hidden />
      </summary>
      <fieldset className="catalog-options">
        <legend className="sr-only">{label}</legend>
        {choices.map((choice) => <label className="catalog-option" key={choice.value}>
          <input
            className="sr-only"
            type="radio"
            name={name}
            value={choice.value}
            checked={selected.value === choice.value}
            onChange={() => setValue(choice.value)}
            onClick={(event) => {
              if (event.detail > 0) closeAndFocus();
            }}
          />
          <span>{choice.label}</span>
          <Check className="catalog-option-check" size={17} strokeWidth={2.2} aria-hidden />
        </label>)}
      </fieldset>
    </details>
  </div>;
}
