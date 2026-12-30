"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2X2, Headphones, Heart, House } from "lucide-react";
import type { StorefrontCopy } from "@/domain/storefront-copy";
import { useFavorites } from "./mobile-favorites";
import styles from "./mobile-store-home.module.css";

export function StoreTabs({ copy, label, home, base, desktop = false }: {
  copy: StorefrontCopy["mobileHome"]; label: string; home: string; base: string; desktop?: boolean;
}) {
  const path = usePathname();
  const count = Object.keys(useFavorites()).length;
  const tabs = [
    { href: "/", icon: House, text: home, active: path === "/" || path === base },
    { href: base + "/products", icon: Grid2X2, text: copy.catalog, active: path.endsWith("/products") || path.includes("/categories/") },
    { href: "/favorites", icon: Heart, text: copy.favorites, active: path === "/favorites" },
    { href: "/help", icon: Headphones, text: copy.help, active: path === "/help" || path.endsWith("/support") },
  ];
  return <nav className={desktop ? "container-shell header-nav" : styles.bottomNav} aria-label={label}>
    {tabs.map(({ href, icon: Icon, text, active }) =>
      <Link key={href} href={href} aria-current={active ? "page" : undefined}>
        {!desktop && <Icon size={22} strokeWidth={1.7} aria-hidden />}{text}
        {href === "/favorites" && count > 0 && <span className={desktop ? "header-favorite-count" : styles.favoriteCount}>{count}</span>}
      </Link>)}
  </nav>;
}
