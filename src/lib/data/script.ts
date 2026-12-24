export function directionForScript(script?: string) {
  return script === "Arab" || script === "Hebr" ? "rtl" : "ltr";
}

export function scriptClass(script?: string) {
  if (!script) return "script-latn";
  return `script-${script.toLocaleLowerCase()}`;
}

export function languageLabel(language?: string, pendingLabel = "language context pending") {
  return language && language !== "und" ? language : pendingLabel;
}
