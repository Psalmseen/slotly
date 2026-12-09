// Prices are stored as integer cents, so only currencies with two decimal places are supported.
export function priceToCents(price: string) {
  const [whole, fraction = ""] = price.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function centsToPrice(cents: number) {
  return (cents / 100).toFixed(2);
}

export function formatPrice(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}
