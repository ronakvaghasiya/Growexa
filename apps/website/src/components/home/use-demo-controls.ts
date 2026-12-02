"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduce;
}

/** Pause intervals when the demo leaves the viewport. */
export function useInView(enabled = true) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.2 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [enabled]);

  return { ref, inView };
}

export type DemoControls = {
  step: number;
  playing: boolean;
  play: () => void;
  pause: () => void;
  replay: () => void;
  setStep: (n: number) => void;
};

export function useTimedDemo({
  steps,
  intervalMs,
  reduceMotion,
  inView,
}: {
  steps: number;
  intervalMs: number;
  reduceMotion: boolean;
  inView: boolean;
}): DemoControls {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (reduceMotion) {
      setStep(steps - 1);
      setPlaying(false);
      return;
    }
    if (!playing || !inView) return;
    const id = window.setInterval(() => {
      setStep((current) => (current + 1) % steps);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, inView, reduceMotion, steps, intervalMs]);

  const play = useCallback(() => setPlaying(true), []);
  const pause = useCallback(() => setPlaying(false), []);
  const replay = useCallback(() => {
    setStep(0);
    setPlaying(true);
  }, []);

  return { step, playing, play, pause, replay, setStep };
}
