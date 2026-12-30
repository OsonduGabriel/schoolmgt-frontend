// Ready-made designs a school can choose when it has no Excel card of its own. Each one is a
// variation of the two base cards: same fields and calculations, different header and look.
import { STANDARD_LAYOUT } from "./classic.js";
import { FRANKVIC_LAYOUT } from "./frankvic.js";

// the grey fills of the base cards, darkest first
const GREYS = ["#a6a6a6", "#bfbfbf", "#d0d0d0", "#d9d9d9", "#eeeeee", "#f2f2f2"];

function retheme(node, fills) {
  if (Array.isArray(node)) return node.map((n) => retheme(n, fills));
  if (!node || typeof node !== "object") return node;
  return Object.fromEntries(Object.entries(node).map(([key, value]) => [
    key,
    key === "fill" && GREYS.includes(value) ? fills[GREYS.indexOf(value)] : retheme(value, fills),
  ]));
}

// one school heading in place of the two national headings
const schoolHeader = (color) => [
  {
    type: "grid", gap: 0,
    cellStyle: { align: "center", valign: "middle" },
    cols: [{ w: 18 }, { w: 64 }, { w: 18 }],
    rows: [{ height: 60, cells: [
      { image: "images.logo", imageHeight: 58 },
      { parts: [
        { text: "{{school.name}}", style: { size: 17, bold: true, upper: true, color } },
        { text: "{{school.motto}}", showIf: "school.motto", style: { italic: true, size: 9 } },
        { text: "{{school.contact}}", style: { size: 8.5 } },
      ] },
      { text: "" },
    ] }],
  },
  { type: "rule", gap: 4, thickness: 3 },
];

function variant(base, { name, fills, header, fontFamily, fontSize, fit }) {
  const layout = retheme(structuredClone(base), fills || GREYS);
  layout.name = name;
  if (header) layout.blocks.splice(0, 2, ...schoolHeader(header));
  if (fontFamily) layout.page.fontFamily = fontFamily;
  if (fontSize) layout.page.fontSize = fontSize;
  if (fit) layout.page.fit = fit;
  return layout;
}

const BLUE = ["#9fc0ea", "#b7d0f0", "#cadcf4", "#d8e6f7", "#e9f1fb", "#f3f8fd"];
const GREEN = ["#a8d3b4", "#bfdfc8", "#cfe7d5", "#dcede0", "#ebf5ed", "#f4faf5"];
const WHITE = ["#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff"];

export const GALLERY = [
  { id: "frankvic", label: "Bilingual with subject groups", text: "English and French headings, sequences, coefficients, subject groups and remark keys.", layout: FRANKVIC_LAYOUT },
  { id: "standard", label: "Classic bilingual", text: "English and French headings with a simple subject table: scores, total, rank and remark.", layout: STANDARD_LAYOUT },
  { id: "modern", label: "Modern blue", text: "Your logo and school name at the top, blue headings, coefficients and subject groups.",
    layout: variant(FRANKVIC_LAYOUT, { name: "Modern blue", fills: BLUE, header: "#0f3d7a" }) },
  { id: "elegant", label: "Elegant green", text: "A serif lettering with green headings, coefficients and subject groups.",
    layout: variant(FRANKVIC_LAYOUT, { name: "Elegant green", fills: GREEN, header: "#1d5c34", fontFamily: "Georgia, 'Times New Roman', serif" }) },
  { id: "compact", label: "Compact", text: "One school heading and a shorter table, for classes with many subjects.",
    layout: variant(STANDARD_LAYOUT, { name: "Compact", header: "#111111", fontSize: 9 }) },
  { id: "inksaver", label: "Black and white", text: "No shading, to save ink and photocopy cleanly. Coefficients and subject groups.",
    layout: variant(FRANKVIC_LAYOUT, { name: "Black and white", fills: WHITE, header: "#000000" }) },
];
