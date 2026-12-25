import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { paginate } from './paginate.util';

describe('paginate', () => {
  it('resets on filter change and never points past the last page', () =>
    TestBed.runInInjectionContext(() => {
      const items = signal([1, 2, 3, 4, 5]);
      const search = signal('');
      const page = paginate(items, search, 2);

      page.goTo(2);
      expect(page.slice()).toEqual([5]);
      items.set([1, 2, 3, 4]);
      expect(page.pageIndex()).toBe(1);
      expect(page.slice()).toEqual([3, 4]);
      search.set('x');
      expect(page.pageIndex()).toBe(0);
    }));
});
