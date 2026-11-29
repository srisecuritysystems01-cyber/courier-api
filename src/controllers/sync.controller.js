import { Parcel } from '../models/Parcel.js';
import { User } from '../models/User.js';
import { toClient } from '../models/transform.js';
import { awbCheckSchema, missingParcelFields, NEEDS_DETAILS, parcelSchema, pushSchema, userSchema } from '../validation/sync.schemas.js';
import { runAutoStatus } from '../utils/auto-status.js';
const LOCKED = ['DELIVERED', 'DISPATCHED'];

const LOCK_FIELDS = ['awb','partner','direction','date','receiverName','receiverPhone','alternatePhone','receiverAddress',
  'pincode','landmark','senderName','senderPhone','senderAddress','weightKg','pieces','paymentMode','codAmount',
  'prepaidAmount','collectedAmount','paidBy','remarks','deleted'];
  
const PAGE = 1000;
const CLOSED = ['DELIVERED', 'RTO', 'DISPATCHED'];
const ENTITIES = {
  parcels: { Model: Parcel, schema: parcelSchema, adminOnly: false },
  users: { Model: User, schema: userSchema, adminOnly: true },
};

async function upsertIfNewer(Model, doc, serverUpdatedAt) {
  const { id, ...fields } = doc;
  try {
    const r = await Model.updateOne(
      { _id: id, updatedAt: { $lt: fields.updatedAt } },
      { $set: { ...fields, serverUpdatedAt } },
      { upsert: true },
    );
    return r.modifiedCount + r.upsertedCount > 0 ? 'applied' : 'stale';
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?._id) return 'stale';
    if (err.code === 11000) return 'conflict'; 
    throw err;
  }
}

export async function push(req, res) {
  const { changes } = pushSchema.parse(req.body);
  const base = Date.now();
  let applied = 0;
  const rejected = [];

  for (const [i, change] of changes.entries()) {
    const cfg = ENTITIES[change.entity];
    if (cfg.adminOnly && req.user.role !== 'ADMIN') {
      rejected.push({ entity: change.entity, reason: 'forbidden' });
      continue;
    }
    const parsed = cfg.schema.safeParse(change.data);
    if (!parsed.success) {
      rejected.push({ entity: change.entity, id: change.data?.id, reason: 'invalid' });
      continue;
    }
if (change.entity === 'parcels') {
  const p = parsed.data;
  const stored = await Parcel.findById(p.id).lean();

  if (stored && p.updatedAt > stored.updatedAt && LOCKED.includes(stored.status) && p.status === stored.status) {
    const edited = LOCK_FIELDS.some((k) => (stored[k] ?? '') !== (p[k] ?? ''));
    if (edited) {
      rejected.push({ entity: 'parcels', id: p.id, awb: p.awb, reason: 'locked' });
      continue;
    }
  }
  if (!p.deleted) {
    if (NEEDS_DETAILS.includes(p.status)) {
      const missing = missingParcelFields(p);
      if (missing.length) {
        rejected.push({ entity: 'parcels', id: p.id, awb: p.awb, reason: 'incomplete', missing });
        continue;
      }
    }
    const clash = await Parcel.findOne({ awb: p.awb, deleted: false, _id: { $ne: p.id } }).select('_id').lean();
    if (clash) {
      rejected.push({ entity: 'parcels', id: p.id, awb: p.awb, reason: 'duplicate_awb' });
      continue;
    }
  }
}
    const result = await upsertIfNewer(cfg.Model, parsed.data, new Date(base + i));
    if (result === 'applied') applied++;
    else if (result === 'conflict') rejected.push({ entity: change.entity, id: parsed.data.id, reason: 'conflict' });
  }
  res.json({ applied, rejected, serverTime: new Date().toISOString() });
}


export async function awbCheck(req, res) {
  const { awbs } = awbCheckSchema.parse(req.body);
  const found = await Parcel.find({ awb: { $in: awbs }, deleted: false }).select('awb').lean();
  res.json({ existing: [...new Set(found.map((p) => p.awb))] });
}

export async function pull(req, res) {
    await runAutoStatus().catch((e) => console.error('[auto-status]', e.message));
  const since = req.query.since ? new Date(String(req.query.since)) : new Date(0);
  if (Number.isNaN(since.getTime())) return res.status(400).json({ message: 'Invalid "since"' });
  const startedAt = new Date();
  const days = Number(req.query.days);
  const parcelFilter = { serverUpdatedAt: { $gt: since } };
  if (Number.isFinite(days) && days > 0) {
    const cutoff = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
    parcelFilter.$nor = [{ status: { $in: CLOSED }, date: { $lt: cutoff } }];
  }

  const find = (Model, filter) => Model.find(filter).sort({ serverUpdatedAt: 1 }).limit(PAGE).lean();
  const [parcels, users] = await Promise.all([
    find(Parcel, parcelFilter),
    find(User, { serverUpdatedAt: { $gt: since } }),
  ]);

  const limited = [parcels, users].filter((rows) => rows.length === PAGE).map((rows) => rows[rows.length - 1].serverUpdatedAt);
  const more = limited.length > 0;
  const cursor = more ? new Date(Math.min(...limited.map((d) => d.getTime()))) : startedAt;

  res.json({ parcels: parcels.map(toClient), users: users.map(toClient), cursor: cursor.toISOString(), more });
}
