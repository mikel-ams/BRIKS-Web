// Stable, allocation-free compaction of mutable cosmetic arrays.
export function keepAlive(list) {
  let write = 0;
  for (let read = 0; read < list.length; read++) {
    const item = list[read];
    if (item.life > 0) list[write++] = item;
  }
  list.length = write;
  return list;
}
