import { cn } from "@/lib/utils";

/**
 * Background Beams (Aceternity UI), rewritten without the animation library so it stays CSS-only and tiny,
 * and restyled to the EkBaar tokens: thin teal and saffron lines on warm paper at low opacity.
 * Decorative only: aria-hidden, no pointer events, still under prefers-reduced-motion.
 * Never place it behind form fields, confirm cards or tables.
 */
const PATHS = Array.from({ length: 16 }, (_, k) => {
  const x = -200 + k * 38;
  return `M${x} -20C${x + 90} 70 ${x + 230} 120 ${x + 330} 330`;
});

export function BackgroundBeams({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} data-testid="beams">
      <svg className="absolute inset-0 size-full" viewBox="0 0 400 300" fill="none" preserveAspectRatio="xMidYMid slice">
        {PATHS.map((d, i) => (
          <path key={`s${i}`} d={d} stroke={i % 5 === 0 ? "var(--eb-accent)" : "var(--eb-primary)"} strokeOpacity={0.16} strokeWidth={0.6} />
        ))}
        {PATHS.map((d, i) => (
          <path
            key={`a${i}`}
            d={d}
            className="eb-beam"
            stroke={i % 5 === 0 ? "var(--eb-accent)" : "var(--eb-primary)"}
            strokeOpacity={0.5}
            strokeWidth={0.9}
            strokeLinecap="round"
            pathLength={100}
            style={{ animationDelay: `${(i * 0.9) % 7}s`, animationDuration: `${9 + (i % 4) * 2}s` }}
          />
        ))}
      </svg>
    </div>
  );
}
