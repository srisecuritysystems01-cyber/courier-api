import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, DeleteObjectsCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { env } from '../config/env.js';
import { Parcel } from '../models/Parcel.js';
import { HttpError } from '../utils/http-error.js';

const s3 = new S3Client({ region: env.aws.region }); // reads AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY from env
const Bucket = env.aws.bucket;
const PREFIX = 'parcel-photos/';
const ID = /^[A-Za-z0-9-]{8,64}$/;
const keyOf = (id) => `${PREFIX}${id}.jpg`;

function idOf(req) {
  if (!Bucket) throw new HttpError(503, 'Photo storage is not configured');
  if (!ID.test(req.params.id)) throw new HttpError(400, 'Invalid parcel id');
  return req.params.id;
}

export async function putPhoto(req, res) {
  const id = idOf(req);
  if (!Buffer.isBuffer(req.body) || !req.body.length) throw new HttpError(400, 'No image received');
  if (!(await Parcel.exists({ _id: id, deleted: false }))) throw new HttpError(409, 'Parcel is not on the server yet');
  await s3.send(new PutObjectCommand({ Bucket, Key: keyOf(id), Body: req.body, ContentType: req.headers['content-type'] }));
  res.json({ ok: true, at: new Date().toISOString() });
}

export async function getPhoto(req, res) {
  const id = idOf(req);
  let out;
  try {
    out = await s3.send(new GetObjectCommand({ Bucket, Key: keyOf(id) }));
  } catch (e) {
    if (e.name === 'NoSuchKey') throw new HttpError(404, 'No photo');
    throw e;
  }
  if (Date.now() - out.LastModified.getTime() > env.photoTtlMs) {
    out.Body.destroy?.();
    await s3.send(new DeleteObjectCommand({ Bucket, Key: keyOf(id) }));
    throw new HttpError(410, 'Photo deleted');
  }
  res.set('Content-Type', out.ContentType ?? 'image/jpeg');
  res.set('Cache-Control', 'private, no-store');
  out.Body.pipe(res);
}

export async function deletePhoto(req, res) {
  const id = idOf(req);
  await s3.send(new DeleteObjectCommand({ Bucket, Key: keyOf(id) }));
  res.json({ ok: true });
}

/** Deletes every photo older than 3 days (by the time it was uploaded). */
export async function purgeExpiredPhotos() {
  const cutoff = Date.now() - env.photoTtlMs;
  let token;
  do {
    const r = await s3.send(new ListObjectsV2Command({ Bucket, Prefix: PREFIX, ContinuationToken: token }));
    const old = (r.Contents ?? []).filter((o) => o.LastModified.getTime() < cutoff).map((o) => ({ Key: o.Key }));
    if (old.length) await s3.send(new DeleteObjectsCommand({ Bucket, Delete: { Objects: old } }));
    token = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (token);
}