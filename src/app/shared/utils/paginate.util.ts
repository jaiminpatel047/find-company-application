import { Signal, computed, linkedSignal, signal } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';

/**
 * Client-side paging. Goes back to the first page when `resetOn` changes (filters, search, sort)
 * and never points past the last page, e.g. after the last row of a page is deleted.
 */
export function paginate<T>(
  items: Signal<readonly T[]>,
  resetOn: () => unknown,
  initialPageSize = 9,
) {
  const pageSize = signal(initialPageSize);
  const requestedIndex = linkedSignal<unknown, number>({ source: resetOn, computation: () => 0 });
  const totalPages = computed(() => Math.max(1, Math.ceil(items().length / pageSize())));
  const pageIndex = computed(() => Math.min(requestedIndex(), totalPages() - 1));
  const slice = computed(() => {
    const start = pageIndex() * pageSize();
    return items().slice(start, start + pageSize());
  });

  return {
    pageIndex,
    pageSize: pageSize.asReadonly(),
    totalPages,
    slice,
    goTo(index: number): void {
      requestedIndex.set(Math.max(0, index));
    },
    changePage(event: PageEvent): void {
      pageSize.set(event.pageSize);
      requestedIndex.set(event.pageIndex);
    },
  };
}
