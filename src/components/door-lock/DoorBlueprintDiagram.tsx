import React from 'react';

interface DoorBlueprintDiagramProps {
  thicknessLabel?: string;
  backsetLabel?: string;
  stileLabel?: string;
  drawingId?: string;
  className?: string;
}

/**
 * Architectural technical vector blueprint diagram (inspired by Stitch screen f48bfcaaa9c84542bad657a2c31f2d45)
 */
export function DoorBlueprintDiagram({
  thicknessLabel = 'ความหนา: 35 - 50 mm',
  backsetLabel = 'Backset: 60 / 70 mm',
  stileLabel = 'ขอบบังใบ >= 100 - 110 mm',
  drawingId = 'SPEC-SEC-6068',
  className = '',
}: DoorBlueprintDiagramProps) {
  const calloutCards = [
    {
      y: 52,
      title: 'STILE WIDTH CHECK',
      body: 'ผ่าน: บานทึบไม่มีคิ้วกระจกชนมือจับ',
      bodyColor: '#18181B',
    },
    {
      y: 110,
      title: 'MORTISE 6068 STANDARD',
      body: 'ตลับกุญแจมาตรฐานคอนโดและบ้านไทย',
      bodyColor: '#18181B',
    },
    {
      y: 168,
      title: 'DOOR GAP & CLEARANCE',
      body: 'ช่องว่างวงกบ 3-5 มม. / มุ้งลวด ≥ 25 มม.',
      bodyColor: '#EE4D2D',
    },
  ];

  return (
    <div className={`bg-sand/50 p-4 rounded-lg border border-hairline ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-sm text-slate-muted mb-3 uppercase tracking-wider">
        <span>DRAWING: {drawingId}</span>
        <span>SCALE: NTS (DIMENSION: MM)</span>
      </div>

      <svg
        className="w-full h-auto text-ink"
        viewBox="0 0 560 280"
        role="img"
        aria-label="แผนภาพวิศวกรรมแสดงจุดวัดขนาดประตู 3 จุด: ความหนาประตู ระยะ Backset และระยะขอบบังใบ"
      >
        <defs>
          <pattern id="blueprint-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.06"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="560" height="280" fill="url(#blueprint-grid)" />

        {/* Door Stile Isometric / Cross Section Block */}
        <rect x="60" y="40" width="130" height="200" fill="#FFFFFF" stroke="currentColor" strokeWidth="2" />
        <path d="M 60 40 L 90 20 L 220 20 L 190 40 Z" fill="#FAF9F6" stroke="currentColor" strokeWidth="2" />
        <path d="M 190 40 L 220 20 L 220 220 L 190 240 Z" fill="#F4F1EA" stroke="currentColor" strokeWidth="2" />

        {/* Lock Core Cutout / Mortise */}
        <rect x="175" y="90" width="15" height="100" rx="1" fill="#18181B" />
        <circle cx="120" cy="140" r="10" fill="none" stroke="currentColor" strokeDasharray="3,3" strokeWidth="2" />
        <rect x="100" y="130" width="40" height="60" fill="none" stroke="currentColor" strokeDasharray="2,2" strokeWidth="1.5" />

        {/* Dimension A: Thickness */}
        <line x1="190" y1="248" x2="220" y2="228" stroke="#EE4D2D" strokeWidth="2" />
        <path d="M 190 248 L 194 242 M 220 228 L 216 234" stroke="#EE4D2D" strokeWidth="2" />
        <text x="228" y="242" fill="#EE4D2D" fontSize="11" fontWeight="600" fontFamily="monospace">
          {thicknessLabel}
        </text>

        {/* Dimension B: Backset */}
        <line x1="120" y1="248" x2="190" y2="248" stroke="#18181B" strokeWidth="1.5" />
        <line x1="120" y1="243" x2="120" y2="253" stroke="#18181B" strokeWidth="1.5" />
        <line x1="190" y1="243" x2="190" y2="253" stroke="#18181B" strokeWidth="1.5" />
        <text x="118" y="266" fill="#18181B" fontSize="11" fontWeight="600" fontFamily="monospace">
          {backsetLabel}
        </text>

        {/* Dimension C: Stile Width */}
        <line x1="60" y1="30" x2="190" y2="30" stroke="#18181B" strokeWidth="1.5" />
        <line x1="60" y1="25" x2="60" y2="35" stroke="#18181B" strokeWidth="1.5" />
        <line x1="190" y1="25" x2="190" y2="35" stroke="#18181B" strokeWidth="1.5" />
        <text x="62" y="15" fill="#18181B" fontSize="11" fontWeight="600" fontFamily="monospace">
          {stileLabel}
        </text>

        {/* Callout Cards */}
        {calloutCards.map((card) => (
          <g key={card.title} transform={`translate(285, ${card.y})`}>
            <rect width="260" height="48" rx="4" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="1" />
            <text x="12" y="19" fill="#71717A" fontSize="9.5" fontWeight="600" fontFamily="monospace">
              {card.title}
            </text>
            <text x="12" y="36" fill={card.bodyColor} fontSize="10.5" fontWeight="600">
              {card.body}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-3 pt-2.5 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-sm font-mono text-slate-muted">
        <span>STANDARD: DIN 18251 / TIS</span>
        <span>REV. 2026</span>
      </div>
    </div>
  );
}
