"use client";
import { Suspense, lazy, useState } from "react";

import { useKeys } from "./menu";
import { Mock } from "./mock";
import { Segmented } from "./segmented";
import { DemoState } from "./state";

const Stock = lazy(() => import("./stock/window"));

/** The hero: the restyled page to click through, and a switch to the stock page for comparison. */
export function Demo() {
  useKeys();
  const [look, setLook] = useState("Restyled");
  const stock = look === "Stock";
  return (
    <figure className="flex w-full flex-col items-center gap-4">
      <DemoState>
        <div className="lp relative h-[680px] w-full overflow-hidden rounded-xl bg-(--canvas) shadow-[0_24px_48px_-24px_rgb(0_0_0/0.25)] ring ring-(--line) lg:aspect-[16/10] lg:h-auto">
          <div
            inert={stock}
            aria-hidden={stock}
            className={`absolute inset-0 motion-safe:transition-opacity motion-safe:duration-300 ${stock ? "opacity-0" : "opacity-100"}`}
          >
            <Mock />
          </div>
          <div
            inert={!stock}
            aria-hidden={!stock}
            className={`absolute inset-0 bg-(--canvas) motion-safe:transition-opacity motion-safe:duration-300 ${stock ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <Suspense fallback={null}>
              <Stock />
            </Suspense>
          </div>
        </div>
      </DemoState>
      <Segmented
        label="Interface"
        options={["Stock", "Restyled"]}
        value={look}
        onChange={setLook}
        size="md"
      />
    </figure>
  );
}
