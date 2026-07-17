import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { delay, mergeMap } from 'rxjs/operators';
import { StorageService } from './storage.service';
import { BaseEntity, PageRequest, PagedResult } from '../models';

export interface MockApiConfig {
  minDelayMs: number;
  maxDelayMs: number;
  errorRate: number;
}

const DEFAULT_CONFIG: MockApiConfig = {
  minDelayMs: 300,
  maxDelayMs: 700,
  errorRate: 0,
};

@Injectable()
export abstract class MockApiService<T extends BaseEntity> {
  protected config: MockApiConfig = DEFAULT_CONFIG;

  constructor(
    protected readonly storage: StorageService,
    private readonly storageKey: string,
    private readonly seedData: T[],
  ) {
    this.ensureSeeded();
  }

  getAll(): Observable<T[]> {
    return this.simulate(() => this.readAll());
  }

  getById(id: string): Observable<T | null> {
    return this.simulate(() => this.readAll().find((item) => item.id === id) ?? null);
  }

  /** Sayfalama, arama, filtreleme ve sıralama uygulanmış liste. Liste ekranlarının tek veri kaynağı. */
  getPage(request: PageRequest, searchFields: (keyof T)[] = []): Observable<PagedResult<T>> {
    return this.simulate(() => {
      let items = this.readAll();

      if (request.filters) {
        items = this.applyFilters(items, request.filters);
      }
      if (request.search) {
        items = this.applySearch(items, request.search, searchFields);
      }
      if (request.sortField) {
        items = this.applySort(items, request.sortField, request.sortDirection ?? 'asc');
      }

      const total = items.length;
      const start = (request.page - 1) * request.pageSize;
      const paged = items.slice(start, start + request.pageSize);

      return { items: paged, total, page: request.page, pageSize: request.pageSize };
    });
  }

  create(input: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Observable<T> {
    return this.simulate(() => {
      const now = new Date().toISOString();
      const entity = {
        ...input,
        id: this.generateId(),
        createdAt: now,
        updatedAt: now,
      } as T;

      const items = this.readAll();
      items.push(entity);
      this.writeAll(items);

      return entity;
    });
  }

  update(id: string, changes: Partial<Omit<T, 'id' | 'createdAt'>>): Observable<T> {
    return this.simulate(() => {
      const items = this.readAll();
      const index = items.findIndex((item) => item.id === id);
      if (index === -1) {
        throw new Error(`Kayıt bulunamadı: ${id}`);
      }

      const updated: T = {
        ...items[index],
        ...changes,
        updatedAt: new Date().toISOString(),
      };
      items[index] = updated;
      this.writeAll(items);

      return updated;
    });
  }

  delete(id: string): Observable<void> {
    return this.simulate(() => {
      const items = this.readAll().filter((item) => item.id !== id);
      this.writeAll(items);
    });
  }

  protected readAll(): T[] {
    return this.storage.get<T[]>(this.storageKey) ?? [];
  }

  protected writeAll(items: T[]): void {
    this.storage.set(this.storageKey, items);
  }

  private ensureSeeded(): void {
    if (!this.storage.has(this.storageKey)) {
      this.storage.set(this.storageKey, this.seedData);
    }
  }

  private generateId(): string {
    return crypto.randomUUID();
  }

  private applyFilters(items: T[], filters: Record<string, string>): T[] {
    const activeFilters = Object.entries(filters).filter(([, value]) => value !== '' && value != null);
    if (activeFilters.length === 0) {
      return items;
    }
    return items.filter((item) =>
      activeFilters.every(([key, value]) => String((item as Record<string, unknown>)[key]) === value),
    );
  }

  private applySearch(items: T[], search: string, fields: (keyof T)[]): T[] {
    const term = search.trim().toLowerCase();
    if (!term || fields.length === 0) {
      return items;
    }
    return items.filter((item) =>
      fields.some((field) => String(item[field] ?? '').toLowerCase().includes(term)),
    );
  }

  private applySort(items: T[], field: string, direction: 'asc' | 'desc'): T[] {
    const sorted = [...items].sort((a, b) => {
      const valueA = (a as Record<string, unknown>)[field];
      const valueB = (b as Record<string, unknown>)[field];
      if (valueA === valueB) return 0;
      return valueA! > valueB! ? 1 : -1;
    });
    return direction === 'desc' ? sorted.reverse() : sorted;
  }

  protected simulate<R>(work: () => R): Observable<R> {
    const shouldFail = Math.random() < this.config.errorRate;
    const delayMs = this.randomDelay();

    if (shouldFail) {
      return of(null).pipe(
        delay(delayMs),
        mergeMap(() => throwError(() => new Error('Sunucudan yanıt alınamadı. Lütfen tekrar deneyin.'))),
      );
    }
    return of(null).pipe(delay(delayMs), mergeMap(() => of(work())));
  }

  private randomDelay(): number {
    const { minDelayMs, maxDelayMs } = this.config;
    return minDelayMs + Math.random() * (maxDelayMs - minDelayMs);
  }
}