"use client";

import { useEffect, useRef, useState } from "react";

/* Marks its block with data-in="true" the first time it enters the viewport.
   The motion itself lives in CSS (.mask-line, .rise in globals.css), runs once,
   and is skipped entirely under prefers-reduced-motion. */
export function InView({
  as: Tag = "div",
  className,
  children,
}: {
  as?: "div" | "section";
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      // Fires once the block's top is 15% into the viewport, however tall the block is.
      { threshold: 0, rootMargin: "0px 0px -15% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref as React.Ref<never>} data-in={inView ? "true" : "false"} className={className}>
      {children}
    </Tag>
  );
}
