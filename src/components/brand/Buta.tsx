"use client";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Original buta (paisley) ornament — a traditional Azerbaijani motif — drawn as line art.
 * Outer scalloped teardrop with a curled tip, stitched inner rings, a spiral heart,
 * a fan rosette at the base and leaf petals around it.
 */
const OUTER = "M100 262 C46 262 12 222 14 168 C16 110 58 70 108 56 C142 46 160 30 162 8 C186 26 196 56 186 84 C210 108 214 150 202 186 C188 232 150 262 100 262 Z";

const petals = Array.from({ length: 7 }, (_, i) => -72 + i * 24);
const scallops = Array.from({ length: 22 }, (_, i) => i);

export function Buta({ className, animate = true, strokeWidth = 1.6, mirror = false }: { className?: string; animate?: boolean; strokeWidth?: number; mirror?: boolean }) {
  const reduce = useReducedMotion();
  const draw = animate && !reduce;
  const P = ({ d, delay = 0, w = strokeWidth, dash }: { d: string; delay?: number; w?: number; dash?: string }) =>
    draw ? (
      <motion.path d={d} strokeWidth={w} strokeDasharray={dash} initial={{ pathLength: 0, opacity: 0 }} whileInView={{ pathLength: 1, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1.8, delay, ease: [0.16, 1, 0.3, 1] }} />
    ) : (
      <path d={d} strokeWidth={w} strokeDasharray={dash} />
    );
  return (
    <svg viewBox="-10 -10 240 290" aria-hidden="true" className={cn("pointer-events-none select-none", className)} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" style={mirror ? { transform: "scaleX(-1)" } : undefined}>
      {/* scalloped outer edge */}
      <g opacity={0.9}>
        {scallops.map((i) => {
          const t = i / scallops.length;
          const a = Math.PI * 2 * t;
          const cx = 108 + Math.cos(a) * 92 * (a > Math.PI ? 0.95 : 1);
          const cy = 160 + Math.sin(a) * 104;
          return <circle key={i} cx={cx} cy={cy} r={4} strokeWidth={strokeWidth * 0.7} opacity={0.55} />;
        })}
      </g>
      <P d={OUTER} w={strokeWidth * 1.4} />
      <g transform="translate(100 168) scale(0.82) translate(-100 -168)"><P d={OUTER} delay={0.15} dash="3 5" /></g>
      <g transform="translate(100 172) scale(0.64) translate(-100 -172)"><P d={OUTER} delay={0.3} /></g>
      <g transform="translate(100 178) scale(0.44) translate(-100 -178)"><P d={OUTER} delay={0.45} dash="2 4" /></g>
      {/* curled tip */}
      <P d="M162 8 C176 6 184 18 176 26 C170 32 160 26 166 20" delay={0.5} />
      {/* spiral heart */}
      <P d="M100 170 m-2 0 a2 2 0 1 1 4 0 a6 6 0 1 1 -12 0 a10 10 0 1 1 20 0 a15 15 0 1 1 -30 0 a20 20 0 1 1 40 0" delay={0.6} />
      {/* fan rosette at the base */}
      <P d="M62 236 A40 40 0 0 1 138 236" delay={0.7} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI + (Math.PI * (i + 1)) / 10;
        return <P key={i} d={`M100 238 L${100 + Math.cos(a) * 36} ${238 + Math.sin(a) * 36}`} delay={0.75 + i * 0.03} w={strokeWidth * 0.8} />;
      })}
      {/* leaf petals along the lower curve */}
      {petals.map((deg, i) => (
        <g key={deg} transform={`rotate(${deg} 100 160)`}>
          <P d="M100 268 C92 280 92 290 100 296 C108 290 108 280 100 268 Z" delay={0.9 + i * 0.05} w={strokeWidth * 0.8} />
        </g>
      ))}
      {/* small dots inside */}
      {[[70, 130], [130, 120], [150, 160], [58, 190], [142, 205], [92, 100]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.2} fill="currentColor" stroke="none" opacity={0.7} />)}
    </svg>
  );
}

/** Decorative background layer with large butas, used behind sections. */
export function ButaBackdrop({ className, tone = "brand" }: { className?: string; tone?: "brand" | "white" }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <Buta className={cn("absolute -right-16 -top-10 w-[300px] rotate-[18deg] md:w-[420px]", tone === "white" ? "text-white/25" : "text-brand/[0.09]")} />
      <Buta mirror className={cn("absolute -bottom-24 -left-20 w-[260px] -rotate-[24deg] md:w-[360px]", tone === "white" ? "text-white/15" : "text-brand/[0.07]")} />
    </div>
  );
}
