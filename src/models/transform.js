export function toClient(doc) {
  if (!doc) return doc;
  const { _id, __v, serverUpdatedAt, ...rest } = doc;
  return { id: _id, ...rest };
}
