import { Parcel } from '../models/Parcel.js';

export async function migrateLegacy() {
  const r = await Parcel.updateMany(
    { paymentMode: 'TO_PAY' },
    { $set: { paymentMode: 'COD', serverUpdatedAt: new Date() } },
  );
  const now = new Date();
  const r2 = await Parcel.updateMany(
  { status: 'OUT_FOR_DELIVERY' },
  {
    $set: { status: 'RECEIVED', assignedTo: null, assignedName: null, updatedAt: now.toISOString(), serverUpdatedAt: now },
    $push: { history: { status: 'RECEIVED', at: now.toISOString(), by: 'system', note: 'Back to waiting to deliver (give-to-staff step removed)' } },
  },
);
if (r2.modifiedCount) console.log(`[db] moved ${r2.modifiedCount} OUT_FOR_DELIVERY parcels to RECEIVED`);
  if (r.modifiedCount) console.log(`[db] migrated ${r.modifiedCount} TO_PAY parcels to COD`);
}