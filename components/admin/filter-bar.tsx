import { cn } from "@/lib/utils";

/** A GET filter form that keeps its state in the URL (server-rendered). */
export function FilterBar({
  action,
  children,
  className,
}: {
  action: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <form
      method="get"
      action={action}
      className={cn(
        "flex flex-wrap items-end gap-3 rounded-2xl border-2 border-black bg-white px-4 py-4 neo-shadow-sm",
        className,
      )}
    >
      {children}
    </form>
  );
}

/** A compact labelled control for use inside <FilterBar>. */
export function FilterField({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-[10rem] flex-1 flex-col gap-1", className)}>
      <label
        htmlFor={htmlFor}
        className="text-[0.8125rem] font-extrabold uppercase tracking-[0.12em] text-black"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
