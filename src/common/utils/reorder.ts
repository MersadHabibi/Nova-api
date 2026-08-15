export function moveItem<T extends { id: number; position: number }>(
  items: T[],
  id: number,
  newPosition: number,
): T[] {
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const from = sorted.findIndex((item) => item.id === id);
  if (from === -1) {
    return sorted;
  }

  const [item] = sorted.splice(from, 1);
  const clamped = Math.max(0, Math.min(newPosition, sorted.length));
  sorted.splice(clamped, 0, item);
  sorted.forEach((row, index) => {
    row.position = index;
  });
  return sorted;
}

export function reindex<T extends { position: number }>(items: T[]): T[] {
  const sorted = [...items].sort((a, b) => a.position - b.position);
  sorted.forEach((row, index) => {
    row.position = index;
  });
  return sorted;
}
