// Validates req.body against a shared Zod schema and replaces it with the parsed value,
// so routes only ever see clean, defaulted data. Errors go to the central handler as a 400.
export function validate(schema) {
  return (req, res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };
}
