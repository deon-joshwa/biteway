// Display helpers only. Money is stored as integer paise (docs/api.md);
// the server is the source of truth for every total (AGENTS.md §2.2).
export function formatPaise(paise) {
  const value = Math.round(Number(paise) || 0);
  const rupees = Math.floor(Math.abs(value) / 100);
  const remainder = Math.abs(value) % 100;
  const grouped = rupees.toLocaleString('en-IN');
  return `${value < 0 ? '-' : ''}₹${grouped}.${String(remainder).padStart(2, '0')}`;
}

export function DEFAULT_MONEY_RULES() {
  return {
    deliveryFeePaise: 4000,
    freeDeliveryThresholdPaise: 49900,
    taxPercent: 5,
    minimumOrderPaise: 9900,
  };
}
