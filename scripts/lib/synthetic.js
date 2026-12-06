// Synthetic customers and "normal" transactions, generated from a seed so every run
// gives the same data. Used by the model training script and by the seed script.
import { rng } from "../../apps/api/src/scoring/isolationForest.js";

const FIRST = ["Aarav", "Diya", "Rohan", "Ananya", "Vikram", "Sneha", "Kabir", "Isha", "Aditya", "Pooja", "Nikhil", "Kavya", "Siddharth", "Neha", "Yash", "Tanvi"];
const LAST = ["Patil", "Sharma", "Kulkarni", "Deshpande", "Iyer", "Gupta", "Joshi", "Naik", "Mehta", "Reddy", "Shinde", "Bhosale"];
const CITIES = ["Pune", "Mumbai", "Nashik", "Nagpur", "Bengaluru", "Hyderabad"];
const SEGMENTS = ["retail", "salaried", "business", "student"];
const CHANNELS = ["UPI", "UPI", "UPI", "NETBANKING", "CARD"];

export function makeRandom(seed) {
  const random = rng(seed);
  const pick = (arr) => arr[Math.floor(random() * arr.length)];
  const int = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
  // log-normal-ish amount around a mean, so most payments are close to usual and a few are bigger
  const around = (mean, spread = 0.5) => {
    const z = Math.sqrt(-2 * Math.log(random() || 1e-9)) * Math.cos(2 * Math.PI * random());
    return Math.max(10, Math.round(mean * Math.exp(spread * z - (spread * spread) / 2)));
  };
  return { random, pick, int, around };
}

export function makeCustomers(n, r) {
  return Array.from({ length: n }, (_, i) => {
    const id = 1001 + i;
    const segment = r.pick(SEGMENTS);
    const base = { student: 1500, retail: 4000, salaried: 8000, business: 25000 }[segment];
    const first = r.pick(FIRST);
    const last = r.pick(LAST);
    return {
      customerId: `C-${id}`,
      name: `${first} ${last}`,
      email: `${first}.${last}${id}@example.in`.toLowerCase(),
      phone: `+91 9${String(r.int(100000000, 999999999))}`,
      accountNumber: `50100${String(r.int(1000000, 9999999))}`,
      segment,
      accountAgeDays: r.int(60, 3000),
      riskTier: r.random() < 0.1 ? "medium" : "low",
      homeCity: r.pick(CITIES),
      avgAmount: r.around(base, 0.3),
      devices: [`DEV-${id}-A`, ...(r.random() < 0.4 ? [`DEV-${id}-B`] : [])],
      knownBeneficiaries: Array.from({ length: r.int(2, 5) }, (_, k) => `BEN-${id}-${k + 1}`),
    };
  });
}

// Ordinary behaviour: daytime, known device, mostly known payees, usual amounts, home city.
export function normalTxn(c, at, r) {
  const d = new Date(at);
  d.setUTCHours(r.int(3, 16), r.int(0, 59), r.int(0, 59)); // 08:30 to 22:29 IST
  return {
    customerId: c.customerId,
    amount: r.around(c.avgAmount),
    currency: "INR",
    channel: r.pick(CHANNELS),
    beneficiaryId: r.random() < 0.9 ? r.pick(c.knownBeneficiaries) : `BEN-N${r.int(10000, 99999)}`,
    deviceId: r.random() < 0.97 ? r.pick(c.devices) : `DEV-N${r.int(1000, 9999)}`,
    ip: `49.36.${r.int(0, 255)}.${r.int(1, 254)}`,
    ipCity: r.random() < 0.95 ? c.homeCity : r.pick(CITIES),
    timestamp: d,
  };
}

// A customer's history over `days` days ending at `end`, oldest first.
export function normalHistory(c, days, perDay, end, r) {
  const out = [];
  for (let day = days; day >= 1; day--) {
    const n = r.random() < 0.5 ? 0 : r.int(1, perDay);
    for (let k = 0; k < n; k++) out.push(normalTxn(c, end - day * 86400000, r));
  }
  return out.sort((a, b) => a.timestamp - b.timestamp);
}
