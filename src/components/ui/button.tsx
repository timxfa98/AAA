import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold uppercase tracking-wider transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hextech-400 focus-visible:ring-offset-2 focus-visible:ring-offset-abyss-950 disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        // Hextech-Button wie "Find Match" im Client
        default:
          "border border-hextech-400/70 bg-linear-to-b from-abyss-700 to-abyss-850 text-ice-100 shadow-[0_0_0_1px_rgb(10_200_185/0.15),0_0_18px_-6px_rgb(10_200_185/0.6)] hover:border-hextech-300 hover:text-white hover:shadow-[0_0_0_1px_rgb(95_240_224/0.4),0_0_24px_-4px_rgb(10_200_185/0.8)]",
        gold:
          "border border-gold-400/80 bg-linear-to-b from-[#1e2328] to-abyss-950 text-gold-100 hover:border-gold-300 hover:text-white hover:shadow-[0_0_22px_-6px_rgb(200_155_60/0.8)]",
        win: "border border-win/60 bg-win/10 text-win hover:bg-win/20 hover:shadow-[0_0_20px_-6px_rgb(46_229_157/0.8)]",
        loss: "border border-loss/60 bg-loss/10 text-loss hover:bg-loss/20 hover:shadow-[0_0_20px_-6px_rgb(255_92_108/0.8)]",
        outline: "border border-abyss-500 bg-transparent text-ice-200 hover:border-ice-400 hover:text-white",
        ghost: "text-ice-300 hover:bg-abyss-700/60 hover:text-white",
        destructive: "border border-loss/50 bg-transparent text-loss hover:bg-loss/15",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-8 px-3 text-xs",
        lg: "h-12 px-7 text-base",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
