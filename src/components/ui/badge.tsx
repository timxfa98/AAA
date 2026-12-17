import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-ice-400/40 bg-ice-500/10 text-ice-300",
        hextech: "border-hextech-400/50 bg-hextech-400/10 text-hextech-300",
        gold: "border-gold-400/60 bg-gold-500/10 text-gold-300",
        win: "border-win/50 bg-win/10 text-win",
        loss: "border-loss/50 bg-loss/10 text-loss",
        maybe: "border-maybe/50 bg-maybe/10 text-maybe",
        muted: "border-abyss-500 bg-abyss-700/50 text-ice-300/70",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  pulse?: boolean;
}

export function Badge({ className, variant, pulse, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {pulse && <span className="size-1.5 rounded-full bg-current animate-glow" aria-hidden />}
      {children}
    </span>
  );
}
