function fmtTime(t) {
  if (t < 0) t = 0;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  const cs = Math.floor((t - Math.floor(t)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escapeText(text) {
  return String(text)
    .replace(/\\/g, "\\\\")
    .replace(/\{/g, "\\{")
    .replace(/\}/g, "\\}")
    .replace(/\r?\n/g, " ")
    .trim();
}

export function buildAssFromWords({ words, width = 720, height = 1280, fontSize = 78, marginV = 200 } = {}) {
  if (!Array.isArray(words) || words.length === 0) return null;

  const cleaned = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = words[i + 1];
    let start = Math.max(0, Number(w.start) || 0);
    let end = Math.max(start + 0.05, Number(w.end) || start + 0.3);
    if (next && end > next.start) end = Math.max(start + 0.05, next.start - 0.01);
    if (end - start < 0.15) end = start + 0.15;
    const text = escapeText(w.word).replace(/^\s+|\s+$/g, "");
    if (!text) continue;
    cleaned.push({ start, end, text });
  }

  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "ScaledBorderAndShadow: yes",
    "WrapStyle: 2",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: TikTok,Arial,${fontSize},&H00FFFFFF,&H000000FF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,5,2,2,40,40,${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"
  ].join("\n");

  const events = cleaned.map(c =>
    `Dialogue: 0,${fmtTime(c.start)},${fmtTime(c.end)},TikTok,,0,0,0,,{\\fad(60,60)\\t(0,90,\\fscx115\\fscy115)}${c.text}`
  ).join("\n");

  return header + "\n" + events + "\n";
}
