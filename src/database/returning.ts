export function returningOne<T>(rows: T[]): T {
  const row = rows[0];
  if (!row) {
    throw new Error('Database write did not return a row');
  }
  return row;
}
