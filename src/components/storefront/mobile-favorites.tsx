"use client";

import { Heart } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import styles from "./mobile-store-home.module.css";

type FavoritesCopy = StorefrontCopy["mobileHome"];
const storageKey = "dailyshop-favorites";
const changeEvent = "dailyshop-favorites-change";
let sessionFavorites: string | undefined;

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

function getSnapshot() {
  if (sessionFavorites !== undefined) return sessionFavorites;
  try {
    return window.localStorage.getItem(storageKey) ?? "{}";
  } catch {
    return "{}";
  }
}

function readFavorites(snapshot: string): Record<string, string> {
  try {
    const data: unknown = JSON.parse(snapshot);
    if (data === null || typeof data !== "object") return {};
    return Object.fromEntries(Object.entries(data).filter((entry): entry is [string, string] =>
      /^\/[a-z]{2}\/products\/[a-z0-9-]+$/.test(entry[0]) && typeof entry[1] === "string"));
  } catch {
    return {};
  }
}

export function useFavorites() {
  return readFavorites(useSyncExternalStore(subscribe, getSnapshot, () => "{}"));
}

function toggleFavorite(href: string, name: string) {
  const favorites = readFavorites(getSnapshot());
  if (href in favorites) delete favorites[href];
  else favorites[href] = name;

  const next = JSON.stringify(favorites);
  try {
    window.localStorage.setItem(storageKey, next);
    sessionFavorites = undefined;
  } catch {
    sessionFavorites = next;
  }
  window.dispatchEvent(new Event(changeEvent));
}

type FavoriteProps = { href: string; name: string; copy: FavoritesCopy };

export function FavoriteButton(props: FavoriteProps) {
  const favorites = useFavorites();
  return <FavoriteToggle {...props} selected={props.href in favorites} />;
}

export function FavoriteToggle({ href, name, copy, selected }: FavoriteProps & { selected: boolean }) {
  return <button type="button" className={styles.favorite} aria-pressed={selected}
    aria-label={`${selected ? copy.remove : copy.save} · ${name}`} onClick={() => toggleFavorite(href, name)}>
    <Heart size={18} strokeWidth={1.7} fill={selected ? "currentColor" : "none"} aria-hidden />
  </button>;
}
