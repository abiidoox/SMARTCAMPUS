import { computed, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';

import { PaginatedResponse, QueryParams, QueryValue } from '../models/api.model';
import { ApiError } from '../models/api-error';

export type ListLoader<T> = (params: QueryParams) => Observable<PaginatedResponse<T>>;

export interface ListStateOptions {
  pageSize: number;
}

export class ListState<T> {
  readonly items = signal<T[]>([]);
  readonly loading = signal(false);
  readonly error = signal<ApiError | null>(null);
  readonly page = signal(1);
  readonly pageSize = signal(20);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly sort = signal<string | null>(null);
  readonly direction = signal<'asc' | 'desc'>('asc');
  readonly search = signal('');
  readonly filters = signal<Record<string, QueryValue>>({});

  readonly rangeStart = computed(() =>
    this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1,
  );
  readonly rangeEnd = computed(() => Math.min(this.page() * this.pageSize(), this.total()));
  readonly isEmpty = computed(() => !this.loading() && !this.error() && this.items().length === 0);

  private requestId = 0;

  constructor(
    private readonly loader: ListLoader<T>,
    options: Partial<ListStateOptions> = {},
  ) {
    if (options.pageSize) {
      this.pageSize.set(options.pageSize);
    }
  }

  async load(): Promise<void> {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);

    try {
      const response = await firstValueFrom(this.loader(this.params()));
      if (requestId !== this.requestId) {
        return;
      }
      this.items.set(response.results);
      this.total.set(response.count);
      this.page.set(response.page);
      this.pageSize.set(response.page_size);
      this.totalPages.set(response.total_pages);
    } catch (error) {
      if (requestId !== this.requestId) {
        return;
      }
      this.error.set(ApiError.from(error));
      this.items.set([]);
      this.total.set(0);
      this.totalPages.set(0);
    } finally {
      if (requestId === this.requestId) {
        this.loading.set(false);
      }
    }
  }

  setPage(page: number): void {
    if (page < 1 || page === this.page()) {
      return;
    }
    this.page.set(page);
    void this.load();
  }

  setPageSize(pageSize: number): void {
    if (pageSize === this.pageSize()) {
      return;
    }
    this.pageSize.set(pageSize);
    this.page.set(1);
    void this.load();
  }

  setSearch(search: string): void {
    const value = search.trim();
    if (value === this.search()) {
      return;
    }
    this.search.set(value);
    this.page.set(1);
    void this.load();
  }

  setFilter(key: string, value: QueryValue): void {
    const next = { ...this.filters() };
    if (value === null || value === undefined || value === '') {
      delete next[key];
    } else {
      next[key] = value;
    }
    this.filters.set(next);
    this.page.set(1);
    void this.load();
  }

  setFilters(values: Record<string, QueryValue>): void {
    const next = { ...this.filters(), ...values };
    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === undefined || value === '') {
        delete next[key];
      }
    }
    this.filters.set(next);
    this.page.set(1);
    void this.load();
  }

  resetFilters(): void {
    this.filters.set({});
    this.search.set('');
    this.page.set(1);
    void this.load();
  }

  setSort(key: string): void {
    if (this.sort() === key) {
      this.direction.update((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sort.set(key);
      this.direction.set('asc');
    }
    this.page.set(1);
    void this.load();
  }

  setOrdering(key: string, direction: 'asc' | 'desc'): void {
    if (this.sort() === key && this.direction() === direction) {
      return;
    }
    this.sort.set(key);
    this.direction.set(direction);
    this.page.set(1);
    void this.load();
  }

  params(): QueryParams {
    return {
      ...this.filters(),
      search: this.search() || undefined,
      ordering: this.sort()
        ? `${this.direction() === 'desc' ? '-' : ''}${this.sort()}`
        : undefined,
      page: this.page(),
      page_size: this.pageSize(),
    };
  }
}
