/** Copies text: the Clipboard API first, then execCommand for blocked or older browsers. Throws when both fail. */
export async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    /* no Clipboard API or permission denied: fall back to execCommand */
  }
  const previous = document.activeElement as HTMLElement | null;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(area);
  previous?.focus();
  if (!ok) throw new Error("copy failed");
}
