import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind class names safely, resolving conflicts.
 * Used in every component's className composition.
 *
 * @example
 * cn("px-4 py-2", isLarge && "px-6 py-3", className)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── Scoped localStorage helper ──────────────────────────────────────────────
// Prevents cross-account data leaks by requiring workspace_id in every key.
// Returns null if workspaceId is not yet available (session still hydrating).

const ALLOWED_GLOBAL_KEYS = new Set(["vepartment-theme", "vepartment-last-user"]);

export function scopedStorage(workspaceId: string | undefined | null) {
  return {
    get(key: string): string | null {
      if (!workspaceId) return null;
      return localStorage.getItem(`${key}-${workspaceId}`);
    },
    set(key: string, value: string): void {
      if (!workspaceId) return;
      localStorage.setItem(`${key}-${workspaceId}`, value);
    },
    remove(key: string): void {
      if (!workspaceId) return;
      localStorage.removeItem(`${key}-${workspaceId}`);
    },
    /** Direct key access — only for keys in the allowed global list */
    globalGet(key: string): string | null {
      if (process.env.NODE_ENV === "development" && !ALLOWED_GLOBAL_KEYS.has(key)) {
        console.warn(`[scopedStorage] Unscoped localStorage access: "${key}". Use scopedStorage.get() instead.`);
      }
      return localStorage.getItem(key);
    },
  };
}
