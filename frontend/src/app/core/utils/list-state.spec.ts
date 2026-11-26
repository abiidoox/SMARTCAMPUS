import { of, throwError } from 'rxjs';

import { HttpErrorResponse } from '@angular/common/http';

import { ListState } from './list-state';

interface Item {
  id: number;
}

function page(results: Item[], overrides: Record<string, number> = {}) {
  return {
    count: results.length,
    page: 1,
    page_size: 20,
    total_pages: 1,
    next: null,
    previous: null,
    results,
    ...overrides,
  };
}

describe('ListState', () => {
  it('loads a page and exposes pagination ranges', async () => {
    const loader = vi.fn(() => of(page([{ id: 1 }, { id: 2 }], { count: 42, total_pages: 3 })));
    const state = new ListState<Item>(loader);

    await state.load();

    expect(loader).toHaveBeenCalledWith({
      search: undefined,
      ordering: undefined,
      page: 1,
      page_size: 20,
    });
    expect(state.items()).toEqual([{ id: 1 }, { id: 2 }]);
    expect(state.total()).toBe(42);
    expect(state.totalPages()).toBe(3);
    expect(state.rangeStart()).toBe(1);
    expect(state.rangeEnd()).toBe(20);
    expect(state.isEmpty()).toBe(false);
  });

  it('includes search, filters, and ordering in requests', async () => {
    const loader = vi.fn(() => of(page([])));
    const state = new ListState<Item>(loader);

    state.setSearch('  lab  ');
    state.setFilter('is_active', true);
    state.setFilter('room', null);
    state.setSort('code');
    state.setSort('code');
    await state.load();

    expect(state.search()).toBe('lab');
    expect(state.filters()).toEqual({ is_active: true });
    expect(state.sort()).toBe('code');
    expect(state.direction()).toBe('desc');
    expect(loader).toHaveBeenLastCalledWith({
      is_active: true,
      search: 'lab',
      ordering: '-code',
      page: 1,
      page_size: 20,
    });
  });

  it('resets to the first page when search changes', async () => {
    const loader = vi.fn(() => of(page([])));
    const state = new ListState<Item>(loader);

    state.page.set(3);
    state.setSearch('sensor');

    expect(state.page()).toBe(1);
  });

  it('stores a friendly error and clears stale rows', async () => {
    const loader = vi.fn(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { error: { code: 'permission_denied', message: 'Not allowed.' } },
          }),
      ),
    );
    const state = new ListState<Item>(loader);
    state.items.set([{ id: 1 }]);

    await state.load();

    expect(state.error()?.code).toBe('permission_denied');
    expect(state.items()).toEqual([]);
    expect(state.loading()).toBe(false);
  });
});
