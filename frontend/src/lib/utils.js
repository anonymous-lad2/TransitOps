import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines and merges class names, resolving conflicts using tailwind-merge.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
