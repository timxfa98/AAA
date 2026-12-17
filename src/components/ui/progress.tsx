import { cn } from "@/lib/utils";

export function Progress({
  value,
  max = 100,
  className,
  tone = "gold",
  label,
}: {
  value: number;
  max?: number;
  className?: string;
  tone?: "gold" | "hextech" | "win";
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fill = {
    gold: "from-gold-700 via-gold-500 to-gold-300 shadow-[0_0_12px_rgb(200_155_60/0.6)]",
    hextech: "from-hextech-700 via-hextech-500 to-hextech-300 shadow-[0_0_12px_rgb(10_200_185/0.6)]",
    win: "from-emerald-700 via-win to-emerald-200 shadow-[0_0_12px_rgb(46_229_157/0.6)]",
  }[tone];
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      className={cn("h-2.5 w-full overflow-hidden rounded-full border border-abyss-600 bg-abyss-950", className)}
    >
      <div
        className={cn("h-full rounded-full bg-linear-to-r transition-[width] duration-700", fill)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
