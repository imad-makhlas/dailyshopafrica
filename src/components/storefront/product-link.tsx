"use client";

import { useSyncExternalStore, type ComponentProps } from "react";

const desktopQuery = "(min-width: 721px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function isDesktop() {
  return window.matchMedia(desktopQuery).matches;
}

export function ProductLink(props: Omit<ComponentProps<"a">, "target" | "rel"> & { href: string }) {
  const desktop = useSyncExternalStore(subscribe, isDesktop, () => false);
  // Document navigation gives each product a fresh scroll position and lets Back restore the catalog.
  return <a {...props} target={desktop ? "_blank" : undefined} rel={desktop ? "noopener" : undefined} />;
}
