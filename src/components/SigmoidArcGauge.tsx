import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

interface SigmoidArcGaugeProps {
  probability: number; // 0..1
  threshold: number;   // 0..1
  isPhishing: boolean;
}

/**
 * Precision Polar Calibration Instrument inspired by ThreeUI's `performance-gauges` & `diagnostics-panel`.
 * Uses GSAP (`useGSAP`) to smoothly sweep the probability arc and needle with reduced-motion fallback.
 */
export const SigmoidArcGauge: React.FC<SigmoidArcGaugeProps> = ({
  probability,
  threshold,
  isPhishing,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const arcFillRef = useRef<SVGPathElement | null>(null);
  const needleGroupRef = useRef<SVGGElement | null>(null);
  const stateObj = useRef({ p: probability });

  const R = 52;
  const CX = 68;
  const CY = 66;
  const ARC_LEN = Math.PI * R; // 180-degree semi-circle circumference

  useGSAP(
    () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const applyP = (val: number) => {
        const clamped = Math.max(0, Math.min(1, val));
        if (arcFillRef.current) {
          arcFillRef.current.style.strokeDashoffset = `${ARC_LEN * (1 - clamped)}`;
        }
        if (needleGroupRef.current) {
          const deg = -90 + clamped * 180;
          needleGroupRef.current.setAttribute('transform', `translate(${CX}, ${CY}) rotate(${deg})`);
        }
      };

      if (reduce) {
        stateObj.current.p = probability;
        applyP(probability);
        return;
      }

      gsap.to(stateObj.current, {
        p: probability,
        duration: 0.42,
        ease: 'power3.out',
        onUpdate: () => applyP(stateObj.current.p),
      });
    },
    { dependencies: [probability], scope: svgRef }
  );

  // Threshold marker coordinates along semi-circle (-180deg to 0deg)
  const tauRad = Math.PI * (1 - threshold);
  const tauInnerX = CX + (R - 8) * Math.cos(tauRad);
  const tauInnerY = CY - (R - 8) * Math.sin(tauRad);
  const tauOuterX = CX + (R + 8) * Math.cos(tauRad);
  const tauOuterY = CY - (R + 8) * Math.sin(tauRad);

  const ticks = Array.from({ length: 11 }, (_, idx) => {
    const frac = idx / 10;
    const rad = Math.PI * (1 - frac);
    const major = idx % 5 === 0;
    const r1 = R + (major ? 4 : 5);
    const r2 = R + (major ? 10 : 8);
    return {
      idx,
      major,
      x1: CX + r1 * Math.cos(rad),
      y1: CY - r1 * Math.sin(rad),
      x2: CX + r2 * Math.cos(rad),
      y2: CY - r2 * Math.sin(rad),
    };
  });

  const strokeColor = isPhishing ? '#fb7185' : '#34d399';

  return (
    <div className="flex flex-col items-center shrink-0">
      <svg
        ref={svgRef}
        viewBox="0 0 136 82"
        className="w-36 h-[86px] overflow-visible"
        role="img"
        aria-label={`Spam probability ${(probability * 100).toFixed(1)} percent against threshold ${(threshold * 100).toFixed(0)} percent`}
      >
        {/* Polar Graduation Ticks */}
        {ticks.map((t) => (
          <line
            key={t.idx}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? 'rgba(226,232,240,0.45)' : 'rgba(148,163,184,0.22)'}
            strokeWidth={t.major ? 1.4 : 1}
          />
        ))}

        {/* Track Arc */}
        <path
          d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={7}
          strokeLinecap="round"
        />

        {/* Active Probability Arc */}
        <path
          ref={arcFillRef}
          d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={ARC_LEN}
          strokeDashoffset={ARC_LEN * (1 - probability)}
        />

        {/* Threshold (tau) Calibration Marker */}
        <line
          x1={tauInnerX}
          y1={tauInnerY}
          x2={tauOuterX}
          y2={tauOuterY}
          stroke="#38bdf8"
          strokeWidth={2.2}
          strokeLinecap="round"
        />

        {/* Needle Pivot Group */}
        <g
          ref={needleGroupRef}
          transform={`translate(${CX}, ${CY}) rotate(${-90 + probability * 180})`}
        >
          <line
            x1={0}
            y1={2}
            x2={0}
            y2={-(R - 11)}
            stroke="#f8fafc"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <circle cx={0} cy={0} r={3.5} fill="#0b1018" stroke="#f8fafc" strokeWidth={1.6} />
        </g>

        {/* Value Readout */}
        <text
          x={CX}
          y={CY + 14}
          textAnchor="middle"
          className="font-mono text-[10px] fill-[#8494ac]"
        >
          0.0 · τ={threshold.toFixed(2)} · 1.0
        </text>
      </svg>
    </div>
  );
};
