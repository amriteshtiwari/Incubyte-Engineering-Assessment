export function formatMoney(cents, symbol = "$") {
  if (cents === null || cents === undefined) return "—";
  const amount = Math.round(cents / 100);
  return `${symbol}${amount.toLocaleString("en-US")}`;
}

export function formatUsdCompact(cents) {
  if (cents === null || cents === undefined) return "—";
  const dollars = cents / 100;
  if (dollars >= 1_000_000_000) return `$${(dollars / 1_000_000_000).toFixed(2)}B`;
  if (dollars >= 1_000_000) return `$${(dollars / 1_000_000).toFixed(2)}M`;
  if (dollars >= 1_000) return `$${(dollars / 1_000).toFixed(1)}K`;
  return `$${dollars.toFixed(0)}`;
}

export function bandBadgeClass(status) {
  switch (status) {
    case "below_band":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "above_band":
      return "bg-purple-100 text-purple-800 border-purple-200";
    default:
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
}

export function bandLabel(status) {
  switch (status) {
    case "below_band":
      return "Below Band";
    case "above_band":
      return "Above Band";
    default:
      return "In Band";
  }
}
