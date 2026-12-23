import { describe, expect, it } from "@jest/globals";

import {
  RESULTS_IN_VIEW,
  countInView,
  needsResultsFrame,
  resultsCamera,
} from "@/components/map/services/bounds";

// rnmapbox's visible bounds: [[east, north], [west, south]].
const VIEW: [[number, number], [number, number]] = [
  [10.8, 60.0],
  [10.7, 59.9],
];
const NO_INSET = { top: 0, bottom: 0, left: 0, right: 0 };

describe("countInView", () => {
  it("counts the coordinates inside the bounds", () => {
    const coords: [number, number][] = [
      [10.75, 59.95],
      [10.71, 59.91],
      [10.9, 59.95], // east of the view
      [10.75, 60.1], // north of the view
    ];
    expect(countInView(coords, VIEW, NO_INSET)).toBe(2);
  });

  it("leaves out the parts the controls cover", () => {
    // Near the top edge: under the search bar once a quarter is covered.
    const coords: [number, number][] = [[10.75, 59.99]];
    expect(countInView(coords, VIEW, NO_INSET)).toBe(1);
    expect(countInView(coords, VIEW, { ...NO_INSET, top: 0.25 })).toBe(0);
  });
});

describe("needsResultsFrame", () => {
  it("frames when fewer than RESULTS_IN_VIEW results are in view", () => {
    expect(RESULTS_IN_VIEW).toBe(3);
    expect(needsResultsFrame(1, 13)).toBe(true);
    expect(needsResultsFrame(3, 13)).toBe(false);
    expect(needsResultsFrame(40, 428)).toBe(false);
  });

  it("needs no more in view than there are results", () => {
    expect(needsResultsFrame(1, 1)).toBe(false);
    expect(needsResultsFrame(1, 2)).toBe(true);
    expect(needsResultsFrame(2, 2)).toBe(false);
    expect(needsResultsFrame(0, 0)).toBe(false);
  });
});

describe("resultsCamera", () => {
  const view = { width: 360, height: 800 };
  const padding = { top: 190, right: 48, bottom: 140, left: 48 };
  const origin: [number, number] = [10.75, 59.92];

  it("centres on the person and zooms out to far results", () => {
    const near: [number, number][] = [[10.76, 59.925]];
    const far: [number, number][] = [[10.2, 59.7]]; // across the county
    const a = resultsCamera(origin, near, view, padding);
    const b = resultsCamera(origin, far, view, padding);
    expect(a.center).toEqual(origin);
    expect(b.zoom).toBeLessThan(a.zoom);
    expect(b.zoom).toBeGreaterThanOrEqual(8);
  });

  it("frames the nearest few, not one far result", () => {
    const oslo: [number, number][] = [
      [10.752, 59.921],
      [10.755, 59.918],
      [10.748, 59.924],
    ];
    const withFar = [...oslo, [10.2, 59.7] as [number, number]];
    expect(resultsCamera(origin, withFar, view, padding).zoom).toBe(
      resultsCamera(origin, oslo, view, padding).zoom,
    );
  });

  it("never comes closer than street level", () => {
    const here: [number, number][] = [[10.7501, 59.9201]];
    expect(resultsCamera(origin, here, view, padding).zoom).toBe(14);
  });
});
