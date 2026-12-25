import { useEffect, useRef } from "react";
import HL from "./kernel.js";

/** The contract of a Hairline figure: draw into the svg, name what is under the pointer in `read`. */
export type Mount = (
  host: { stage: HTMLElement; svg: SVGElement; read: { textContent: string } },
  value: number,
) => { destroy: () => void };

interface HairlineFigureProps {
  mount: Mount;
  /** The figure's own strength number (card stagger, sheet gap). */
  value: number;
  label: string;
  className?: string;
}

export function HairlineFigure({ mount, value, label, className }: Readonly<HairlineFigureProps>) {
  const stageRef = useRef<HTMLDivElement>(null);
  const readRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const stage = stageRef.current!;
    HL.inject(document);
    const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);
    const read = {
      set textContent(text: string) {
        readRef.current!.textContent = text === "rest" ? "" : text;
      },
    };
    const figure = mount({ stage, svg, read }, value);
    return () => {
      figure.destroy();
      svg.remove();
    };
  }, [mount, value]);

  return (
    <div className={className}>
      <div ref={stageRef} data-hairline="" role="img" aria-label={label} />
      <p ref={readRef} aria-hidden="true" className="-mt-10 h-4 text-center text-faint text-xs" />
    </div>
  );
}
