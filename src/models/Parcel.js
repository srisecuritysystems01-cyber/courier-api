import { Schema, model } from 'mongoose';

const eventSchema = new Schema(
  { status: String, at: String, by: String, note: { type: String, default: '' } },
  { _id: false },
);

const parcelSchema = new Schema(
  {
    _id: { type: String, required: true },
    awb: { type: String, required: true, index: true },
    partner: { type: String, enum: ['ST_COURIER', 'FRANCH_EXPRESS'], required: true },
    direction: { type: String, enum: ['INBOUND', 'OUTBOUND'], required: true },
status: { type: String, enum: ['RECEIVED','DELIVERED','UNDELIVERED','RTO','BOOKED','DISPATCHED'], required: true },
alternatePhone: { type: String, default: '' },   // NEW (mongoose also strips unknown keys)
dialConfirmed: { type: Boolean, default: false },
    date: { type: String, required: true, index: true },
    receiverName: { type: String, default: '' },
    receiverPhone: { type: String, default: '' },
    receiverAddress: { type: String, default: '' },
    pincode: { type: String, default: '' },
    landmark: { type: String, default: '' },
    senderName: { type: String, default: '' },
    senderPhone: { type: String, default: '' },
    weightKg: { type: Number, default: 0 },
    pieces: { type: Number, default: 1 },
paymentMode: { type: String, enum: ['PREPAID', 'COD'], default: 'PREPAID' },
    codAmount: { type: Number, default: 0 },
        prepaidAmount: { type: Number, default: 0 },
   senderAddress: { type: String, default: '' },
       photoAt: { type: String, default: null },
    autoStatusApplied: { type: Boolean, default: false },
    collectedAmount: { type: Number, default: 0 },
    paidBy: { type: String, enum: ['CASH', 'UPI'], default: null },
    assignedTo: { type: String, default: null },
    assignedName: { type: String, default: null },
    remarks: { type: String, default: '' },
    deliveredAt: { type: String, default: null },
    history: { type: [eventSchema], default: [] },
    createdBy: { type: String, default: '' },
    deleted: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    serverUpdatedAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false },
);

export const Parcel = model('Parcel', parcelSchema);
