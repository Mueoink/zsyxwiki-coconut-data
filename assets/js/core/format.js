const numberFormatter = new Intl.NumberFormat("zh-CN");
const compactFormatter = new Intl.NumberFormat("zh-CN", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatNumber(value) {
  return numberFormatter.format(Number.isFinite(Number(value)) ? Number(value) : 0);
}

export function formatCompactNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0";
  return Math.abs(number) >= 100_000 ? compactFormatter.format(number) : numberFormatter.format(number);
}

export function formatPercent(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0%";
  return `${Number((number * 100).toFixed(1))}%`;
}

export function formatDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "未知" : dateFormatter.format(date);
}

export function avatarUrl(qq, baseUrl) {
  return `${baseUrl}${encodeURIComponent(String(qq ?? ""))}`;
}

export function gameWinRate(wins, plays) {
  return plays > 0 ? wins / plays : 0;
}
