/** Formats an amount for user-facing text such as notifications: 954 + 'USD' → "$954.00". */
export function formatMoneyText(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** Formats a stored UTC calendar date for user-facing text: 2027-01-10 → "Jan 10, 2027". */
export function formatDateText(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
