import { cn } from "@growexa/ui";

/** Original automation lattice graphic — not a product screenshot. */
export function AutomationLattice({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 360"
      className={cn("h-auto w-full", className)}
      role="img"
      aria-label="Illustrated automation workflow lattice"
    >
      <defs>
        <linearGradient id="lat-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0B1420" />
          <stop offset="100%" stopColor="#12303A" />
        </linearGradient>
        <linearGradient id="lat-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0E7C74" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#1B6B9E" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <rect width="560" height="360" rx="24" fill="url(#lat-bg)" />
      <g opacity="0.35" stroke="#2DD4BF" strokeWidth="1">
        {[60, 120, 180, 240, 300].map((y) => (
          <line key={y} x1="40" y1={y} x2="520" y2={y} />
        ))}
        {[80, 160, 240, 320, 400, 480].map((x) => (
          <line key={x} x1={x} y1="40" x2={x} y2="320" />
        ))}
      </g>
      <path
        d="M90 250 C160 250 170 110 250 110 S340 250 420 250"
        fill="none"
        stroke="url(#lat-line)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {[
        { x: 90, y: 250, label: "Capture" },
        { x: 250, y: 110, label: "Qualify" },
        { x: 420, y: 250, label: "Follow-up" },
      ].map((node) => (
        <g key={node.label} transform={`translate(${node.x} ${node.y})`}>
          <circle r="18" fill="#0E7C74" />
          <circle r="7" fill="#C98512" />
          <text
            y="42"
            textAnchor="middle"
            fill="#E8EEF4"
            fontSize="13"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {node.label}
          </text>
        </g>
      ))}
      <text
        x="40"
        y="44"
        fill="#9AA8B5"
        fontSize="12"
        fontFamily="Plus Jakarta Sans, sans-serif"
        letterSpacing="0.08em"
      >
        WORKFLOW LATTICE · ILLUSTRATIVE
      </text>
    </svg>
  );
}

export function CrmBoardIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 520 340"
      className={cn("h-auto w-full", className)}
      role="img"
      aria-label="Illustrated CRM pipeline board"
    >
      <rect width="520" height="340" rx="20" fill="#FFFFFF" stroke="#C8D2DC" />
      <rect x="0" y="0" width="520" height="48" rx="20" fill="#E4EAEF" />
      <rect x="0" y="28" width="520" height="20" fill="#E4EAEF" />
      <text x="24" y="30" fill="#0B1420" fontSize="14" fontFamily="Space Grotesk, sans-serif" fontWeight="600">
        Lead pipeline
      </text>
      <text x="400" y="30" fill="#4A5568" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
        Simulated demo
      </text>
      {[
        { x: 24, title: "New", cards: 3, color: "#1B6B9E" },
        { x: 184, title: "Qualified", cards: 2, color: "#0E7C74" },
        { x: 344, title: "Follow-up", cards: 2, color: "#C98512" },
      ].map((col) => (
        <g key={col.title} transform={`translate(${col.x} 68)`}>
          <text fill="#4A5568" fontSize="12" fontFamily="Plus Jakarta Sans, sans-serif">
            {col.title}
          </text>
          {Array.from({ length: col.cards }).map((_, i) => (
            <g key={i} transform={`translate(0 ${28 + i * 72})`}>
              <rect width="148" height="60" rx="10" fill="#F2F5F7" stroke="#C8D2DC" />
              <rect width="4" height="60" rx="2" fill={col.color} />
              <rect x="16" y="16" width="88" height="8" rx="4" fill="#C8D2DC" />
              <rect x="16" y="34" width="56" height="8" rx="4" fill="#E4EAEF" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
