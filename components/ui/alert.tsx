import { cn } from "@/lib/utils";

export type AlertTone = "info" | "success" | "warning" | "danger";

const tones: Record<AlertTone, string> = {
  info: "bg-white text-black",
  success: "bg-[#b7c6c2] text-black",
  warning: "bg-[#ffe17c] text-black",
  danger: "bg-[#ff5f57] text-black",
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: AlertTone;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "rounded-2xl border-2 border-black px-4 py-3 text-sm font-medium leading-relaxed neo-shadow-sm",
        tones[tone],
        className,
      )}
    >
      {title ? <p className="mb-1 font-extrabold">{title}</p> : null}
      {children}
    </div>
  );
}
