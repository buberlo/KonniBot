"use client";

import { useEffect, useState } from "react";

const IDLE = "/brand/idle_neutral.webp";
const TALK = "/brand/talking_neutral.webp";
const STILL = "/brand/neutral__eyes_open__mouth_closed.webp";

export function Mascot({ line }: { line: string }) {
  const [hot, setHot] = useState(false);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  const src = reduce ? STILL : hot ? TALK : IDLE;

  return (
    <div
      className="stage relative overflow-hidden rounded-[2rem] border border-white/10 px-6 pb-2 pt-8 shadow-[0_24px_60px_rgb(8_12_24_/_0.28)]"
      onMouseEnter={() => setHot(true)}
      onMouseLeave={() => setHot(false)}
    >
      <p className="bubble relative mx-auto mb-2 max-w-[16rem] px-4 py-3 text-sm font-medium leading-snug">{line}</p>
      <img
        src={src}
        alt="KonniBot, Konrad’s face. He blinks while idle and talks when the pointer is over him."
        width={512}
        height={512}
        fetchPriority="high"
        className="mx-auto w-full max-w-[22rem]"
      />
    </div>
  );
}
