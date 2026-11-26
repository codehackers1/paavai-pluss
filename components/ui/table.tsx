import { cn } from "@/lib/utils";

/**
 * Responsive table primitive. Wrapped in a horizontally scrollable region on
 * small screens (with an accessible label) rather than squeezing columns.
 */
export function TableWrap({
  children,
  label,
  className,
}: {
  children: React.ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "w-full overflow-x-auto rounded-2xl border-2 border-black bg-white neo-shadow-sm",
        className,
      )}
    >
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b-2 border-black bg-[#b7c6c2]">
      <tr>{children}</tr>
    </thead>
  );
}

export function TH({
  children,
  className,
  scope = "col",
}: {
  children?: React.ReactNode;
  className?: string;
  scope?: "col" | "row";
}) {
  return (
    <th
      scope={scope}
      className={cn(
        "px-4 py-3 text-[0.8125rem] font-extrabold uppercase tracking-[0.1em] text-black",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function TBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y-2 divide-black/15">{children}</tbody>;
}

export function TR({ children }: { children: React.ReactNode }) {
  return (
    <tr className="align-middle transition-colors hover:bg-[#ffe17c]/50">
      {children}
    </tr>
  );
}

export function TD({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return <td className={cn("px-4 py-3 text-ink-soft", className)}>{children}</td>;
}
