import { z } from 'zod';

const iso = z.string().min(10).max(40);
const text = (max = 500) => z.string().max(max).default('');
const money = z.coerce.number().min(0).max(100_000_000).default(0);
const phone = z.string().regex(/^(\d{10})?$/, 'Phone must be exactly 10 digits').default('');
const pincode = z.string().regex(/^(\d{6})?$/, 'Pincode must be exactly 6 digits').default('');
const paymentMode = z.preprocess(
  (v) => (v === 'TO_PAY' ? 'COD' : v),
  z.enum(['PREPAID', 'COD']),
).default('PREPAID');

export const NEEDS_DETAILS = ['DELIVERED', 'RTO'];

export function missingParcelFields(p) {
  const m = [];
  if (!p.receiverName?.trim()) m.push('receiverName');
  if (!/^\d{10}$/.test(p.receiverPhone)) m.push('receiverPhone');
  if (!p.receiverAddress?.trim()) m.push('receiverAddress');
  if (p.paymentMode === 'COD' && !(p.codAmount > 0)) m.push('codAmount');
  return m;
}
export const awbCheckSchema = z.object({
  awbs: z.array(z.string().min(1).max(60)).max(1000),
});

export const parcelSchema = z
  .object({
    id: z.string().min(8).max(64),
    awb: z.string().min(3).max(60).regex(/^\S+$/, 'AWB cannot contain spaces'),
    partner: z.enum(['ST_COURIER', 'FRANCH_EXPRESS']),
    direction: z.enum(['INBOUND', 'OUTBOUND']),
    
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    receiverName: text(200),
   status: z.preprocess(
  (v) => (v === 'OUT_FOR_DELIVERY' ? 'RECEIVED' : v), 
  z.enum(['RECEIVED', 'DELIVERED', 'UNDELIVERED', 'RTO', 'BOOKED', 'DISPATCHED']),
),
dialConfirmed: z.boolean().default(false),
receiverPhone: phone,
alternatePhone: phone, 
    photoAt: z.string().nullable().default(null),
    autoStatusApplied: z.boolean().default(false),
    receiverAddress: text(500),
    pincode,
    landmark: text(120),
    senderName: text(200),
    senderPhone: phone,
    senderAddress: text(500),
    weightKg: money,
    pieces: z.coerce.number().int().min(0).max(100000).default(1),
   paymentMode,
    codAmount: money,
        prepaidAmount: money,
    collectedAmount: money,
    paidBy: z.enum(['CASH', 'UPI']).nullable().default(null),
    assignedTo: z.string().nullable().default(null),
    assignedName: z.string().nullable().default(null),
    remarks: text(500),
    deliveredAt: z.string().nullable().default(null),
    history: z
      .array(z.object({ status: z.string(), at: z.string(), by: z.string().default(''), note: z.string().default('') }))
      .max(200)
      .default([]),
    createdBy: text(120),
    deleted: z.boolean().default(false),
    createdAt: iso,
    updatedAt: iso,
  })
  .superRefine((p, ctx) => {
    if (p.paymentMode === 'COD' && !(p.codAmount > 0)) ctx.addIssue({ code: 'custom', path: ['codAmount'], message: 'COD amount is required' });
    if (p.status === 'DELIVERED' && !p.deliveredAt) ctx.addIssue({ code: 'custom', path: ['deliveredAt'], message: 'Delivered time is required' });
    if (p.direction === 'INBOUND' && ['BOOKED', 'DISPATCHED'].includes(p.status)) ctx.addIssue({ code: 'custom', path: ['status'], message: 'Invalid status for inbound' });
    if (p.direction === 'OUTBOUND' && !['BOOKED', 'DISPATCHED'].includes(p.status)) ctx.addIssue({ code: 'custom', path: ['status'], message: 'Invalid status for outbound' });
  });

export const userSchema = z.object({
  id: z.string().min(8).max(64),
  name: z.string().min(1).max(120),
  username: z.string().regex(/^[a-z0-9._-]{3,60}$/, 'Username: 3+ letters, digits, . _ -'),
  passwordHash: z.string().length(64),
  role: z.enum(['ADMIN', 'OPERATOR', 'DELIVERY']),
  phone,
  active: z.boolean().default(true),
  deleted: z.boolean().default(false),
  createdAt: iso,
  updatedAt: iso,
});

export const pushSchema = z.object({
  changes: z.array(z.object({ entity: z.enum(['parcels', 'users']), data: z.unknown() })).max(500),
});

export const loginSchema = z.object({
  username: z.string().min(1).max(60),
  passwordHash: z.string().length(64),
});