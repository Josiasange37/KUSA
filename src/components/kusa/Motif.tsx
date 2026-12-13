/* KUSA textile motif, drawn as vectors so it stays crisp at any size and
   follows the theme tokens. A cluster is a staircase of half-square triangles
   anchored in one corner; inside an <InView> block its cells pop in diagonal
   by diagonal (styles: .motif-cell in globals.css). */

type Corner = "tl" | "tr" | "bl" | "br";

const FLIP: Record<Corner, string> = {
  tl: "",
  tr: "-scale-x-100",
  bl: "-scale-y-100",
  br: "-scale-x-100 -scale-y-100",
};

export function MotifCluster({
  steps = 7,
  corner = "tl",
  className = "",
  seed = 0,
  tone = "dark",
}: {
  steps?: number;
  corner?: Corner;
  className?: string;
  seed?: number;
  /** "light" draws the weave in pale mint for dark grounds. */
  tone?: "dark" | "light";
}) {
  const c = 20;
  const ink = tone === "light" ? "#E7F2ED" : "var(--color-forest)";
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < steps; r++) {
    for (let col = 0; col < steps - r; col++) {
      const x = col * c;
      const y = r * c;
      const edge = r + col === steps - 1;
      const gold = !edge && (r * 7 + col * 3 + seed) % 9 === 0;
      cells.push(
        <g key={`${r}-${col}`} className="motif-cell" style={{ "--i": r + col } as React.CSSProperties}>
          {/* lower-left triangle: the forest weave */}
          <polygon points={`${x},${y} ${x},${y + c} ${x + c},${y + c}`} fill={ink} opacity={tone === "light" ? 0.22 : 1} />
          {/* upper-right triangle: filled inside the cluster, open on its diagonal edge */}
          {!edge && (
            <polygon
              points={`${x},${y} ${x + c},${y} ${x + c},${y + c}`}
              fill={gold ? "var(--color-gold)" : ink}
              opacity={gold ? 1 : tone === "light" ? 0.07 : 0.16}
            />
          )}
        </g>
      );
    }
  }
  return (
    <svg
      viewBox={`0 0 ${steps * c} ${steps * c}`}
      className={`pointer-events-none select-none ${FLIP[corner]} ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {cells}
    </svg>
  );
}
