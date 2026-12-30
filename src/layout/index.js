import { LEGACY_LAYOUT } from "./layouts/classic.js";
import { GALLERY } from "./layouts/gallery.js";

// Built-in designs. Uploaded Excel templates (a later step) will be stored per school in the same JSON shape.
export const BUILT_IN_LAYOUTS = GALLERY;

export const LEGACY = LEGACY_LAYOUT;

export const layoutById = (id) => BUILT_IN_LAYOUTS.find((l) => l.id === id)?.layout || null;

// The design a school gets until it picks one: averaged sequences with coefficients -> Frankvic style
export const defaultLayoutId = (scheme) => (scheme?.combineMethod === "average" ? "frankvic" : "standard");
