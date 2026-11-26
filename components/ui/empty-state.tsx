import { cn } from "@/lib/utils";

export function EmptyState({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed border-black bg-white/70 px-6 py-12",
        className,
      )}
    >
      {eyebrow ? <p className="type-eyebrow">{eyebrow}</p> : null}
      <h3 className="type-title">{title}</h3>
      {description ? (
        <p className="max-w-prose text-sm font-medium text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
