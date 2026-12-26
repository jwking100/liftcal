import { PLATE_COLORS_BY_UNIT, PLATE_DIAMETERS_BY_UNIT, PLATE_THICKNESS_BY_UNIT } from "@/lib/constants";
import { useWeightUnit } from "@/contexts/WeightUnitContext";

interface BarbellVisualProps {
  perSide: number[];
}

const VIEW_HEIGHT = 160;
const CENTER_Y = VIEW_HEIGHT / 2 - 6;
const BAR_HALF_WIDTH = 90;
const COLLAR_WIDTH = 8;
const GAP = 1.5;

/** Plates below this thickness are too narrow to fit a legible label. */
const MIN_LABEL_WIDTH = 10;

function platesWidth(perSide: number[], thicknessMap: Record<number, number>) {
  return perSide.reduce((sum, plate) => sum + (thicknessMap[plate] ?? 10) + GAP, 0);
}

function platePieces(
  plate: number,
  x: number,
  width: number,
  height: number,
  key: string,
  colorMap: Record<number, string>,
) {
  const fill = colorMap[plate] ?? "#9ca3af";
  const showLabel = width >= MIN_LABEL_WIDTH;
  return (
    <g key={key}>
      <rect
        x={x}
        y={CENTER_Y - height / 2}
        width={width}
        height={height}
        rx={3}
        fill={fill}
        stroke="hsl(222 47% 6%)"
        strokeWidth={1.5}
      />
      {/* glossy highlight for a bit of depth */}
      <rect
        x={x + width * 0.15}
        y={CENTER_Y - height / 2 + height * 0.1}
        width={Math.max(width * 0.3, 1.5)}
        height={height * 0.3}
        rx={width * 0.15}
        fill="white"
        opacity={0.18}
      />
      {showLabel && (
        <text
          x={x + width / 2}
          y={CENTER_Y + height / 2 + 15}
          textAnchor="middle"
          fontSize={11}
          fontWeight={700}
          fill="hsl(210 40% 92%)"
        >
          {plate}
        </text>
      )}
    </g>
  );
}

export function BarbellVisual({ perSide }: BarbellVisualProps) {
  const { unit } = useWeightUnit();
  const colors = PLATE_COLORS_BY_UNIT[unit];
  const diameters = PLATE_DIAMETERS_BY_UNIT[unit];
  const thickness = PLATE_THICKNESS_BY_UNIT[unit];

  const sleeveWidth = platesWidth(perSide, thickness) + COLLAR_WIDTH + 10;
  const centerX = BAR_HALF_WIDTH + sleeveWidth;
  const totalWidth = centerX * 2;

  // Right side: innermost plate first (closest to bar), building outward.
  let xRight = centerX + BAR_HALF_WIDTH;
  const rightPlates = perSide.map((plate, index) => {
    const width = thickness[plate] ?? 10;
    const height = diameters[plate] ?? 60;
    const el = platePieces(plate, xRight, width, height, `r-${plate}-${index}`, colors);
    xRight += width + GAP;
    return el;
  });
  const rightCollarX = xRight;

  // Left side mirrors the right side.
  let xLeft = centerX - BAR_HALF_WIDTH;
  const leftPlates = perSide.map((plate, index) => {
    const width = thickness[plate] ?? 10;
    const height = diameters[plate] ?? 60;
    xLeft -= width + GAP;
    return platePieces(plate, xLeft + GAP, width, height, `l-${plate}-${index}`, colors);
  });
  const leftCollarX = xLeft - COLLAR_WIDTH;

  return (
    <div className="h-40 w-full sm:h-48">
      <svg
        viewBox={`0 0 ${totalWidth} ${VIEW_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full"
        role="img"
        aria-label={`Barbell loaded with ${perSide.length} plate${perSide.length === 1 ? "" : "s"} per side`}
      >
        <defs>
          <linearGradient id="bar-steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(215 25% 70%)" />
            <stop offset="45%" stopColor="hsl(215 15% 42%)" />
            <stop offset="100%" stopColor="hsl(215 20% 30%)" />
          </linearGradient>
          <radialGradient id="floor-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="black" stopOpacity={0.45} />
            <stop offset="100%" stopColor="black" stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* floor shadow for depth */}
        <ellipse cx={centerX} cy={CENTER_Y + 48} rx={totalWidth * 0.4} ry={10} fill="url(#floor-shadow)" />

        {/* bar */}
        <rect x={0} y={CENTER_Y - 5} width={totalWidth} height={10} rx={3} fill="url(#bar-steel)" />
        {/* center knurling marker */}
        <rect x={centerX - 1} y={CENTER_Y - 5} width={2} height={10} fill="hsl(222 47% 6%)" />

        {leftPlates}
        <rect x={leftCollarX} y={CENTER_Y - 13} width={COLLAR_WIDTH} height={26} rx={2} fill="hsl(174 72% 45%)" />

        {rightPlates}
        <rect x={rightCollarX} y={CENTER_Y - 13} width={COLLAR_WIDTH} height={26} rx={2} fill="hsl(174 72% 45%)" />
      </svg>
    </div>
  );
}
