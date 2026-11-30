const months = new Map();
const monthNames = [
  ["january", "janeiro"],
  ["february", "fevereiro"],
  ["march", "março"],
  ["april", "abril"],
  ["may", "maio"],
  ["june", "junho"],
  ["july", "julho"],
  ["august", "agosto"],
  ["september", "setembro"],
  ["october", "outubro"],
  ["november", "novembro"],
  ["december", "dezembro"],
];
monthNames.forEach((names, index) => {
  names.forEach((name) => {
    months.set(name, index + 1);
    months.set(name.slice(0, 3), index + 1);
  });
});

export function dateLabel(value) {
  if (value == null || String(value).trim() === "") return "Não informada";
  const text = String(value).trim();
  if (/^\d{4}$/.test(text)) return text;

  let year, month, day;
  let match;
  if ((match = /^(\d{4})-(\d{2})(?:-(\d{2})(?:[T ].*)?)?$/.exec(text))) {
    [, year, month, day] = match;
  } else if ((match = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(text))) {
    [, day, month, year] = match;
    // Preserve day/month order unless the value is unambiguously month/day.
    if (Number(month) > 12 && Number(day) <= 12) [day, month] = [month, day];
  } else {
    const normalized = text.toLocaleLowerCase("pt-BR").replace(/[,.]/g, "");
    if ((match = /^([a-zç]+)\s+(?:(\d{1,2})\s+)?(\d{4})$/.exec(normalized))) {
      month = months.get(match[1]);
      [, , day, year] = match;
    } else if ((match = /^(\d{1,2})\s+([a-zç]+)\s+(\d{4})$/.exec(normalized))) {
      [, day, , year] = match;
      month = months.get(match[2]);
    }
  }

  if (!year || !month) return text;
  const date = new Date(
    `${year}-${String(month).padStart(2, "0")}-${String(day || 1).padStart(2, "0")}T12:00:00Z`,
  );
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCMonth() + 1 !== Number(month) ||
    date.getUTCDate() !== Number(day || 1)
  )
    return text;
  return date.toLocaleDateString("pt-BR", {
    ...(day ? { day: "2-digit" } : {}),
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}
