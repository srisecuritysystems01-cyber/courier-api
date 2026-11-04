import { Schema, model } from 'mongoose';

const userSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['ADMIN', 'OPERATOR', 'DELIVERY'], default: 'DELIVERY' },
    phone: { type: String, default: '' },
    active: { type: Boolean, default: true },
    deleted: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    serverUpdatedAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false },
);

userSchema.index({ username: 1 }, { unique: true, partialFilterExpression: { deleted: false } });

export const User = model('User', userSchema);
