interface TicketQrSvgProps {
  seed: string;
  size?: number;
}

export function TicketQrSvg({ seed, size = 76 }: TicketQrSvgProps) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const cells: { x: number; y: number }[] = [];
  const grid = 7;
  for (let row = 0; row < grid; row += 1) {
    for (let col = 0; col < grid; col += 1) {
      const isCorner =
        (row < 2 && col < 2) ||
        (row < 2 && col >= grid - 2) ||
        (row >= grid - 2 && col < 2);
      const bit = ((hash >>> ((row * grid + col) % 24)) & 1) === 1;
      if (isCorner || bit) {
        cells.push({ x: col, y: row });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      className="rounded-lg border border-slate-200 bg-white p-1.5"
      aria-label={`Ticket QR code ${seed}`}
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + 0.08}
          y={cell.y + 0.08}
          width={0.84}
          height={0.84}
          rx={0.14}
          fill="#0f172a"
        />
      ))}
    </svg>
  );
}
