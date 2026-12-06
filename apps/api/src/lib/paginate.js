// Shared list helper: ?page=1&limit=20, newest first, returns the list envelope.
export async function paginate(Model, filter, query, { sort = { createdAt: -1 }, select } = {}) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const [data, total] = await Promise.all([
    Model.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .select(select)
      .lean(),
    Model.countDocuments(filter),
  ]);
  return { data, page, limit, total };
}

// Builds a createdAt range filter from ?from=&to= (ISO dates).
export function dateRange(query, field = "createdAt") {
  const range = {};
  if (query.from) range.$gte = new Date(query.from);
  if (query.to) range.$lte = new Date(query.to);
  return Object.keys(range).length ? { [field]: range } : {};
}
