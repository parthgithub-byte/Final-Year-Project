// Turns one transaction plus the customer's recent history into plain numbers.
// The rules and the Isolation Forest both read from here, so they always agree on
// what "new device" or "velocity" means.

export const FEATURES = [
  "amountRatio", // amount / customer average, log-scaled
  "txnsLast10m",
  "txnsLast24h",
  "newDevice",
  "newBeneficiary",
  "hourIST",
  "ipMismatch",
];

const TEN_MIN = 10 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

// Transactions are Indian, so "odd hour" is judged in IST (UTC+5:30), not server time.
export function hourIST(date) {
  const d = new Date(new Date(date).getTime() + 5.5 * 3600 * 1000);
  return d.getUTCHours();
}

// history = the customer's earlier transactions (any order); only the last 24h matter
export function extractFeatures(txn, customer, history = []) {
  const at = new Date(txn.timestamp ?? Date.now()).getTime();
  const before = history.filter((h) => {
    const t = new Date(h.timestamp).getTime();
    const same = txn._id != null && String(h._id) === String(txn._id);
    return t < at && t >= at - DAY && !same;
  });
  const avg = Math.max(1, customer?.avgAmount ?? 5000);
  const seenBeneficiaries = new Set([...(customer?.knownBeneficiaries ?? []), ...before.map((h) => h.beneficiaryId)]);
  const seenDevices = new Set([...(customer?.devices ?? []), ...before.map((h) => h.deviceId)]);

  return {
    amount: txn.amount,
    avgAmount: avg,
    amountRatio: Math.log1p(txn.amount / avg),
    txnsLast10m: before.filter((h) => new Date(h.timestamp).getTime() >= at - TEN_MIN).length,
    txnsLast24h: before.length,
    newDevice: seenDevices.has(txn.deviceId) ? 0 : 1,
    newBeneficiary: seenBeneficiaries.has(txn.beneficiaryId) ? 0 : 1,
    hourIST: hourIST(at),
    ipMismatch: txn.ipCity && customer?.homeCity && txn.ipCity !== customer.homeCity ? 1 : 0,
  };
}

export function toVector(features) {
  return FEATURES.map((name) => features[name]);
}
