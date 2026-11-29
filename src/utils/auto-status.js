import { Parcel } from '../models/Parcel.js';
import { env } from '../config/env.js';

const istDay = (daysAgo) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() - daysAgo * 86_400_000));

// How auto-delivered COD parcels are recorded as paid (the app needs Cash or UPI for the cash/UPI split).
const AUTO_PAID_BY = 'CASH';

const RULES = [
  { direction: 'INBOUND', from: 'RECEIVED', to: 'DELIVERED', note: 'Auto-marked delivered after 2 days' },
  { direction: 'OUTBOUND', from: 'BOOKED', to: 'DISPATCHED', note: 'Auto-marked sent to branch after 2 days' },
];

let lastRun = 0;

export async function runAutoStatus({ force = false } = {}) {
  if (!force && Date.now() - lastRun < 5 * 60_000) return 0;
  lastRun = Date.now();
  const dateFilter = { $lte: istDay(env.autoStatusDays) };
  if (env.autoStatusFrom) dateFilter.$gte = env.autoStatusFrom;

  let total = 0;
  for (const r of RULES) {
    const now = new Date();
    const iso = now.toISOString();
    const set = {
      status: r.to,
      autoStatusApplied: true,
      updatedAt: iso,
      serverUpdatedAt: now,
      history: { $concatArrays: [{ $ifNull: ['$history', []] }, [{ status: r.to, at: iso, by: 'Auto', note: r.note }]] },
    };
    if (r.to === 'DELIVERED') {
      Object.assign(set, {
        deliveredAt: iso,
        assignedTo: null,
        assignedName: 'Auto',
        // COD: fully settled. Prepaid: nothing to collect.
        collectedAmount: { $cond: [{ $eq: ['$paymentMode', 'COD'] }, '$codAmount', 0] },
        paidBy: { $cond: [{ $eq: ['$paymentMode', 'COD'] }, { $ifNull: ['$paidBy', AUTO_PAID_BY] }, null] },
      });
    }
    const res = await Parcel.updateMany(
      { deleted: false, direction: r.direction, status: r.from, autoStatusApplied: { $ne: true }, date: dateFilter },
      [{ $set: set }], // pipeline update, so fields can be computed from the parcel itself
    );
    total += res.modifiedCount;
  }

  // One-time repair: parcels auto-delivered earlier with collectedAmount = 0.
  const fixNow = new Date();
  const fixed = await Parcel.updateMany(
    { deleted: false, direction: 'INBOUND', status: 'DELIVERED', assignedName: 'Auto', paymentMode: 'COD', codAmount: { $gt: 0 }, collectedAmount: 0 },
    [{ $set: {
      collectedAmount: '$codAmount',
      paidBy: { $ifNull: ['$paidBy', AUTO_PAID_BY] },
      updatedAt: fixNow.toISOString(),
      serverUpdatedAt: fixNow,
    } }],
  );
  total += fixed.modifiedCount;

  if (total) console.log(`[auto-status] updated ${total} parcels`);
  return total;
}