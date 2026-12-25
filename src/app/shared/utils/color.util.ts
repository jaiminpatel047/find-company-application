/** Tile colours from styles.css. All of them carry dark text. */
export const TILE_COLORS = [
  'var(--mint)',
  'var(--lilac)',
  'var(--butter)',
  'var(--sky)',
  'var(--pink)',
];

export function colorFromName(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TILE_COLORS[hash % TILE_COLORS.length];
}

export function initialsFromName(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}
