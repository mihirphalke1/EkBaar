const TONES = [
  ["#E8F3EF", "#0B5D4B"], ["#FFF3E0", "#8A4D00"], ["#E8F0FA", "#1D4E89"], ["#E7F5EC", "#17692F"], ["#F1F0EA", "#5A6272"],
];

/** Initials in a coloured circle. No photos, no placeholder images. */
export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const words = name.replace(/^Baby\s+/i, "").trim().split(/\s+/);
  const initials = ((words[0]?.[0] ?? "?") + (words[1]?.[0] ?? "")).toUpperCase();
  const tone = TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full text-lg font-bold"
      style={{ width: size, height: size, background: tone[0], color: tone[1] }}
    >
      {initials}
    </span>
  );
}
