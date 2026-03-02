export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function badRequest(res, message, details) {
  return res.status(400).json({ error: message, details });
}
