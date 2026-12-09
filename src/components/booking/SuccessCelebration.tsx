"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";

export function SuccessCelebration() {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    let cancelled = false;
    import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      const opts = { spread: 70, ticks: 160, gravity: 0.9, scalar: 0.9, colors: ["#FF385C", "#222222", "#FFB400", "#00A699"] };
      confetti({ ...opts, particleCount: 70, origin: { x: 0.25, y: 0.35 }, angle: 60 });
      confetti({ ...opts, particleCount: 70, origin: { x: 0.75, y: 0.35 }, angle: 120 });
    });
    return () => { cancelled = true; };
  }, [reduce]);
  return (
    <motion.svg viewBox="0 0 52 52" className="h-20 w-20" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} aria-hidden>
      <motion.circle cx="26" cy="26" r="24" fill="#E8F5E9" stroke="#008A05" strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
      <motion.path d="M15 27 l7 7 l15 -16" fill="none" stroke="#008A05" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.4 }} />
    </motion.svg>
  );
}
