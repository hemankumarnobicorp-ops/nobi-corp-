import { monogram, monogramPath, monogramViewBox } from "@/content/monogram";

export default function Monogram({
  className,
  stroke = "currentColor",
  label,
}: {
  className?: string;
  stroke?: string;
  label?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={monogramViewBox}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {monogram.strokes.map((s, i) => (
        <path
          key={i}
          d={monogramPath(s)}
          fill="none"
          stroke={stroke}
          strokeWidth={monogram.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <circle cx={monogram.dot.x} cy={-monogram.dot.y} r={monogram.dot.r} fill="#E3262E" />
    </svg>
  );
}
