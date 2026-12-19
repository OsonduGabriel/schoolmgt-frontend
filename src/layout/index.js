import { LEGACY_LAYOUT, STANDARD_LAYOUT } from "./layouts/classic.js";
import { FRANKVIC_LAYOUT } from "./layouts/frankvic.js";

// Built-in designs. Uploaded Excel templates (a later step) will be stored per school in the same JSON shape.
export const BUILT_IN_LAYOUTS = [
  { id: "frankvic", label: "Sequences, coefficients and groups (Frankvic style)", layout: FRANKVIC_LAYOUT },
  { id: "standard", label: "Standard (scores, total and remark)", layout: STANDARD_LAYOUT },
];

export const LEGACY = LEGACY_LAYOUT;

export const layoutById = (id) => BUILT_IN_LAYOUTS.find((l) => l.id === id)?.layout || null;

// The design a school gets until it picks one: averaged sequences with coefficients -> Frankvic style
export const defaultLayoutId = (scheme) => (scheme?.combineMethod === "average" ? "frankvic" : "standard");
