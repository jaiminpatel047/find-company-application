const PALETTE = ['#1a73e8','#ea4335','#fbbc04','#34a853','#ff6d00','#46bdc6','#9c27b0','#00796b'];

export function colorFromName(name: string): string {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function initialsFromName(name: string): string {
  return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

export function daysAgo(dateStr: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000));
}

export function todayIso(): string {
  return new Date().toISOString().split('T')[0];
}