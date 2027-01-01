"use client";

import Link from "next/link";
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

export function ProductLink(props: Omit<ComponentProps<typeof Link>, "target" | "rel">) {
  const desktop = useSyncExternalStore(subscribe, isDesktop, () => false);
  return <Link {...props} target={desktop ? "_blank" : undefined} rel={desktop ? "noopener" : undefined} />;
}
