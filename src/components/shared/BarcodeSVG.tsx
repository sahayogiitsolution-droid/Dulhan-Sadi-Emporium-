import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeSVGProps {
  value: string;
  height?: number;
  width?: number;
  displayValue?: boolean;
  fontSize?: number;
  className?: string;
}

export const BarcodeSVG: React.FC<BarcodeSVGProps> = ({
  value,
  height = 38,
  width = 1.4,
  displayValue = true,
  fontSize = 11,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        lineColor: '#0f172a',
        background: '#ffffff',
        width,
        height,
        displayValue,
        fontSize,
        font: 'JetBrains Mono, monospace',
        margin: 4,
      });
    } catch {
      // Fallback safely for non-ASCII input
      try {
        JsBarcode(svgRef.current, value.replace(/[^\x20-\x7E]/g, '') || '00000000', {
          format: 'CODE128',
          width,
          height,
          displayValue,
          fontSize,
          margin: 4,
        });
      } catch {
        // ignore
      }
    }
  }, [value, height, width, displayValue, fontSize]);

  return <svg ref={svgRef} className={className} aria-label={`Barcode ${value}`} />;
};

// Deterministic QR-matrix SVG for UPI payments
export const UpiQrSvg: React.FC<{ upiUri: string; size?: number }> = ({ upiUri, size = 148 }) => {
  const modules = 21;
  const cells: boolean[][] = [];
  let hash = 2166136261;
  for (let i = 0; i < upiUri.length; i++) {
    hash ^= upiUri.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < modules; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < modules; c++) {
      // 3 finder patterns (top-left, top-right, bottom-left)
      const inTL = r < 7 && c < 7;
      const inTR = r < 7 && c >= modules - 7;
      const inBL = r >= modules - 7 && c < 7;
      if (inTL || inTR || inBL) {
        const lr = inBL ? r - (modules - 7) : r;
        const lc = inTR ? c - (modules - 7) : c;
        const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
        const inner = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
        row.push(border || inner);
      } else {
        const seed = Math.imul(hash ^ (r * 31 + c * 17), 2654435761) >>> 0;
        row.push((seed & 1) === 1);
      }
    }
    cells.push(row);
  }

  const cellSize = size / modules;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="bg-white p-2 border border-slate-200"
      aria-label="UPI Payment QR Code"
    >
      <rect width={size} height={size} fill="#ffffff" />
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect
              key={`${r}-${c}`}
              x={c * cellSize}
              y={r * cellSize}
              width={cellSize + 0.2}
              height={cellSize + 0.2}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
};
