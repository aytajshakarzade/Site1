/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function Avatar({ src, name, size = 40, className }: { src?: string | null; name?: string | null; size?: number; className?: string }) {
  const [err, setErr] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // Catch images that failed before hydration (onError would not fire).
  useEffect(() => { const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setErr(true); }, [src]);
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  return src && !err ? (
    <img ref={ref} src={src} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setErr(true)} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-ink font-semibold text-white", className)} style={{ width: size, height: size, fontSize: size * 0.42 }}>{initial}</span>
  );
}
