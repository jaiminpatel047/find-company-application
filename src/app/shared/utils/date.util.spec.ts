import { daysAgo, toDateInput, todayIso } from './date.util';

describe('date utils', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 0, 10, 2, 0) }));
  afterEach(() => vi.useRealTimers());

  it('uses the local calendar day, also shortly after midnight', () => {
    expect(todayIso()).toBe('2026-01-10');
    expect(daysAgo('2026-01-10')).toBe(0);
    expect(daysAgo('2026-01-09')).toBe(1);
  });

  it('returns 0 for missing, invalid and future dates', () => {
    expect([daysAgo(''), daysAgo(null), daysAgo('nope'), daysAgo('2026-02-01')]).toEqual([
      0, 0, 0, 0,
    ]);
  });

  it('turns a timestamp into a value a date input accepts', () => {
    expect(toDateInput(new Date(2026, 0, 9, 23, 30).toISOString())).toBe('2026-01-09');
  });
});
