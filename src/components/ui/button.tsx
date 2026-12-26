import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function buttonClass(variant: "primary" | "outline" = "primary") {
  return cn("button", variant === "outline" && "button-outline");
}

export function Button({ className, ...props }: ComponentProps<"button">) {
  return <button className={cn(buttonClass(), className)} {...props} />;
}
