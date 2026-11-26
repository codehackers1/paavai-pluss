import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "accent";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 border-black font-extrabold uppercase tracking-[0.08em] transition-[transform,box-shadow,background-color,color] duration-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";

const press = "neo-press neo-shadow-sm";

const variants: Record<ButtonVariant, string> = {
  primary: `${press} bg-black text-white hover:bg-black`,
  accent: `${press} bg-[#171e19] text-[#ffe17c]`,
  secondary: `${press} bg-white text-black hover:bg-[#ffe17c]`,
  ghost:
    "border-transparent bg-transparent text-black hover:border-black hover:bg-white/60",
  danger: `${press} bg-[#ff5f57] text-black`,
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 rounded-lg px-3.5 text-[0.8125rem]",
  md: "h-11 px-5 text-xs",
  lg: "h-12 px-6 text-sm",
};

export function buttonClasses(
  options: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {},
): string {
  const { variant = "primary", size = "md", className } = options;
  return cn(base, variants[variant], sizes[size], className);
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button className={buttonClasses({ variant, size, className })} {...props} />
  );
}
