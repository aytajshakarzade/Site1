"use client";
import { animate, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

export function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const mv = useMotionValue(value);
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (reduce) return setDisplay(value);
    const c = animate(mv, value, { duration: 0.5, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setDisplay(v) });
    return () => c.stop();
  }, [value, mv, reduce]);
  const rounded = Math.abs(display - Math.round(display)) < 0.005 || Number.isInteger(value) ? Math.round(display) : Math.round(display * 100) / 100;
  return <span className="tabular-nums">{format(rounded)}</span>;
}
