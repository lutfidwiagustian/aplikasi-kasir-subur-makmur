import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

export default function BarcodeBadge({ value, height = 34, width = 1.4, fontSize = 11 }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, String(value), {
        format: 'CODE128',
        width,
        height,
        displayValue: true,
        fontSize,
        margin: 2,
        background: 'transparent',
      });
    } catch {
      // Fallback jika karakter barcode tidak valid
    }
  }, [value, height, width, fontSize]);

  if (!value) return null;
  return <svg ref={svgRef} className="max-w-full" />;
}
