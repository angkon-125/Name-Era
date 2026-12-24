import type { NameRecord } from "../data/schema";

export type CardTheme = "emerald" | "ivory";
export type CardSize = "square" | "story";

export const CARD_SIZES = { square: { width: 1080, height: 1080 }, story: { width: 1080, height: 1920 } } as const;

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/u);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function drawNameCard(canvas: HTMLCanvasElement, record: NameRecord, theme: CardTheme, size: CardSize) {
  if (typeof document !== "undefined" && document.fonts?.ready) await document.fonts.ready;
  const dimensions = CARD_SIZES[size];
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  const dark = theme === "emerald";
  const background = dark ? "#0B3D35" : "#FAF8F3";
  const foreground = dark ? "#FAF8F3" : "#0B3D35";
  const muted = dark ? "#DCE9E2" : "#61716A";
  const gold = "#C6A15B";
  context.fillStyle = background;
  context.fillRect(0, 0, dimensions.width, dimensions.height);
  context.strokeStyle = dark ? "rgba(220,233,226,.18)" : "rgba(11,61,53,.13)";
  context.lineWidth = 2;
  for (let x = -dimensions.height; x < dimensions.width; x += 36) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x + dimensions.height, dimensions.height); context.stroke(); }
  const padding = 92;
  context.fillStyle = gold;
  context.font = "700 26px Inter, Arial, sans-serif";
  context.fillText("NAME ERA", padding, padding + 12);
  context.fillStyle = foreground;
  context.textAlign = "center";
  context.font = "600 116px Georgia, 'Noto Serif Bengali', serif";
  const titleLines = wrapText(context, record.forms.en, dimensions.width - padding * 2);
  const titleStart = size === "story" ? dimensions.height * 0.31 : dimensions.height * 0.35;
  titleLines.slice(0, 2).forEach((line, index) => context.fillText(line, dimensions.width / 2, titleStart + index * 135));
  context.font = "500 54px 'Noto Sans Bengali', 'Hind Siliguri', sans-serif";
  context.fillStyle = muted;
  context.fillText(record.forms.bn, dimensions.width / 2, titleStart + titleLines.length * 135 + 18);
  if (record.forms.ar) { context.font = "500 48px 'Noto Naskh Arabic', serif"; context.fillText(record.forms.ar, dimensions.width / 2, titleStart + titleLines.length * 135 + 94); }
  const meaningY = size === "story" ? dimensions.height * 0.62 : dimensions.height * 0.64;
  context.fillStyle = gold;
  context.font = "700 22px Inter, Arial, sans-serif";
  context.fillText("MEANING", dimensions.width / 2, meaningY);
  context.fillStyle = foreground;
  context.font = "500 42px 'Noto Sans Bengali', 'Hind Siliguri', Georgia, serif";
  const meaningLines = wrapText(context, `${record.meaning.bn.join(" · ")} · ${record.meaning.en.join(" · ")}`, dimensions.width - padding * 2);
  meaningLines.slice(0, 4).forEach((line, index) => context.fillText(line, dimensions.width / 2, meaningY + 72 + index * 58));
  context.fillStyle = muted;
  context.font = "400 24px Inter, Arial, sans-serif";
  context.fillText(record.origin.join(" · "), dimensions.width / 2, dimensions.height - padding - 18);
  context.textAlign = "start";
  return dimensions;
}
