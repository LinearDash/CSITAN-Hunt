import { Flag } from "lucide-react";

const route = "M 44 100 C 90 100 88 44 155 44 S 195 125 254 125 S 316 59 374 59 S 485 132 432 177 S 345 196 275 246";
const checkpoints = [
  { x: 44, y: 100, fill: "var(--color-brand-red)" },
  { x: 155, y: 44, fill: "var(--color-brand-blue)" },
  { x: 254, y: 125, fill: "white" },
  { x: 374, y: 59, fill: "var(--color-amber)" },
  { x: 432, y: 177, fill: "white" },
];

function Marker() {
  return (
    <g stroke="var(--color-ink)" strokeWidth="3">
      <circle cx="2" cy="3" r="9" fill="var(--color-ink)" />
      <circle r="9" fill="var(--color-amber)" />
      <circle r="2.5" fill="var(--color-ink)" stroke="none" />
    </g>
  );
}

export function HuntScene() {
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 350 48" className="mt-1 block h-10 w-full max-w-[350px] lg:hidden">
        <path d="M 23 22 H 325" stroke="white" strokeWidth="3" strokeDasharray="3 6" strokeLinecap="round" />
        {checkpoints.map(({ x, fill }, index) => (
          <g key={x} transform={`translate(${23 + index * 60} 22)`}>
            <rect x="-12" y="-12" width="30" height="30" rx="7" fill="var(--color-ink)" />
            <rect x="-15" y="-15" width="30" height="30" rx="7" fill={fill} stroke="var(--color-ink)" strokeWidth="3" />
            <text y="1" textAnchor="middle" dominantBaseline="central" className="fill-ink font-heading text-base font-bold">{index + 1}</text>
          </g>
        ))}
        <rect x="309" y="7" width="36" height="36" rx="8" fill="var(--color-ink)" />
        <rect x="306" y="4" width="36" height="36" rx="8" className="fill-brand-red stroke-ink" strokeWidth="3" />
        <Flag x={315} y={13} size={18} className="text-white" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 500 290" className="mt-5 hidden max-h-[38dvh] w-full max-w-[560px] lg:block">
        <defs>
          <mask id="hunt-route-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="290">
            <path d={route} pathLength="1" stroke="white" strokeWidth="12" fill="none"
              className="motion-safe:animate-[hunt-route-draw_14s_linear_infinite]" />
          </mask>
        </defs>
        <path d={route} fill="none" stroke="white" strokeWidth="4" strokeDasharray="4 9"
          strokeLinecap="round" mask="url(#hunt-route-reveal)" />
        {checkpoints.map(({ x, y, fill }, index) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <rect x="-23" y="-23" width="56" height="56" rx="13" fill="var(--color-ink)" />
            <rect x="-28" y="-28" width="56" height="56" rx="13" fill={fill} stroke="var(--color-ink)" strokeWidth="3" />
            <text y="1" textAnchor="middle" dominantBaseline="central" className="fill-ink font-heading text-2xl font-bold">{index + 1}</text>
          </g>
        ))}
        <rect x="250" y="190" width="80" height="80" rx="17" fill="var(--color-ink)" />
        <rect x="245" y="185" width="80" height="80" rx="17" className="fill-brand-red stroke-ink" strokeWidth="3" />
        <Flag x={269} y={199} size={32} className="text-white" />
        <g className="motion-reduce:hidden">
          <animateMotion path={route} dur="14s" keyPoints="0;1;1" keyTimes="0;0.8;1" calcMode="linear" repeatCount="indefinite" />
          <Marker />
        </g>
        <g transform="translate(275 246)" className="hidden motion-reduce:block">
          <Marker />
        </g>
      </svg>
    </>
  );
}
