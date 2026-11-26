import Link from "next/link";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const linkClass =
    "inline-flex h-10 items-center rounded-xl border-2 border-black bg-white px-4 text-xs font-extrabold uppercase tracking-[0.08em] transition-transform hover:translate-x-0.5 hover:translate-y-0.5";
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-3 pt-4"
    >
      {page > 1 ? (
        <Link className={cn(linkClass, "neo-shadow-sm")} href={buildHref(page - 1)} rel="prev">
          ← Previous
        </Link>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-40")}>
          ← Previous
        </span>
      )}
      <span className="type-meta text-ink-muted">
        Page {page} / {totalPages}
      </span>
      {page < totalPages ? (
        <Link className={cn(linkClass, "neo-shadow-sm")} href={buildHref(page + 1)} rel="next">
          Next →
        </Link>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-40")}>
          Next →
        </span>
      )}
    </nav>
  );
}
