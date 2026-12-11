/**
 * Formats an integer amount in USD cents into a clean currency display string.
 */
export function formatCents(
  cents: number,
  options: { showDecimals?: boolean } = {}
): string {
  const { showDecimals = cents % 100 !== 0 } = options;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(cents / 100);
}

/**
 * Formats a budget range in cents for project cards and summaries.
 */
export function formatBudgetRange(
  minCents: number,
  maxCents: number,
  budgetType: "fixed" | "hourly"
): string {
  const suffix = budgetType === "hourly" ? "/hr" : "";
  if (minCents === maxCents) {
    return `${formatCents(minCents)}${suffix}`;
  }
  return `${formatCents(minCents)} – ${formatCents(maxCents)}${suffix}`;
}

/**
 * Formats a date or ISO timestamp cleanly for UI display.
 */
export function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
