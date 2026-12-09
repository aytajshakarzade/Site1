"use client";
import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** next/image with a skeleton while loading and a graceful fallback if a remote photo fails. */
export function SmartImage({ className, alt, ...props }: ImageProps) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  return (
    <span className={cn("relative block overflow-hidden bg-canvas-soft", className)}>
      {state === "loading" && <span className="absolute inset-0 overflow-hidden"><span className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" /></span>}
      {state === "error" ? (
        <span role="img" aria-label={typeof alt === "string" ? alt : ""} className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#f3ece6] to-[#e7dfd8] text-ink-muted">
          <ImageOff className="h-6 w-6 opacity-50" aria-hidden />
        </span>
      ) : (
        <Image
          alt={alt}
          {...props}
          className={cn("object-cover transition-opacity duration-500", state === "ok" ? "opacity-100" : "opacity-0", props.fill ? "" : "h-full w-full")}
          onLoad={() => setState("ok")}
          onError={() => setState("error")}
        />
      )}
    </span>
  );
}
