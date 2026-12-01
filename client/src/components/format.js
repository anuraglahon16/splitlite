// Money is always integer cents; display as $X.XX.
export function formatMoney(cents) {
  return `$${(Math.abs(cents) / 100).toFixed(2)}`;
}

export function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Equal: "Split equally · $30.00 each" ("~$33.33 each" when uneven).
// Exact: "Split by exact amounts · You $400.00, Meera $250.00, Arjun $250.00".
export function formatShare(amountCents, splitCount, splitType, shares) {
  if (splitType === 'exact' && shares) {
    return `Split by exact amounts · ${shares.map((s) => `${s.name} ${formatMoney(s.share_cents)}`).join(', ')}`;
  }
  if (!splitCount) return '';
  const base = Math.floor(amountCents / splitCount);
  const even = base * splitCount === amountCents;
  return `Split equally · ${even ? '' : '~'}${formatMoney(base)} each`;
}

export function pluralMembers(n) {
  return `${n} ${n === 1 ? 'member' : 'members'}`;
}
