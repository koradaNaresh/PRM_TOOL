import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, delay, map, of } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { LoadingIndicatorService } from '../services/loading-indicator.service';

@Injectable({ providedIn: 'root' })
export class MockResourceApi {
  private readonly http = inject(HttpClient);
  private readonly loading = inject(LoadingIndicatorService);
  private readonly base = '/assets/mock-data/';

  list<T extends Record<string, unknown>>(resource: string, fallback: T[] = []): Observable<GenericResponse<T[]>> {
    const stored = this.readStore<T>(resource);
    if (stored) return this.loading.track(of(this.wrap(stored, `${resource} loaded from local mock store`)).pipe(delay(500)));
    return this.loading.track(this.http.get<T[]>(`${this.base}${resource}.json`).pipe(
      catchError(() => of(fallback)),
      map(rows => { this.writeStore(resource, rows); return this.wrap(rows, `${resource} loaded from mock API`); }),
      delay(500)
    ));
  }

  create<T extends Record<string, unknown>>(resource: string, record: T): Observable<GenericResponse<T>> {
    const rows = this.readStore<T>(resource) ?? [];
    const created = { ...record, id: record['id'] ?? `${resource.slice(0, 3).toUpperCase()}-${Date.now()}` } as T;
    this.writeStore(resource, [created, ...rows]);
    return this.loading.track(of(this.wrap(created, 'Record created')).pipe(delay(500)));
  }

  update<T extends Record<string, unknown>>(resource: string, id: string, changes: Partial<T>): Observable<GenericResponse<T | null>> {
    const rows = this.readStore<T>(resource) ?? [];
    let updated: T | null = null;
    const next = rows.map(row => {
      if (String(row['id']) !== id) return row;
      updated = { ...row, ...changes };
      return updated;
    });
    this.writeStore(resource, next);
    return this.loading.track(of(this.wrap(updated, updated ? 'Record updated' : 'Record not found')).pipe(delay(500)));
  }

  delete<T extends Record<string, unknown>>(resource: string, id: string): Observable<GenericResponse<boolean>> {
    const rows = this.readStore<T>(resource) ?? [];
    const next = rows.filter(row => String(row['id']) !== id);
    this.writeStore(resource, next);
    return this.loading.track(of(this.wrap(next.length !== rows.length, 'Record deleted')).pipe(delay(500)));
  }

  private readStore<T>(resource: string): T[] | null {
    if (typeof localStorage === 'undefined') return null;
    try { const value = localStorage.getItem(`prm-data-${resource}`); return value ? JSON.parse(value) as T[] : null; } catch { return null; }
  }

  private writeStore<T>(resource: string, rows: T[]): void {
    if (typeof localStorage !== 'undefined') localStorage.setItem(`prm-data-${resource}`, JSON.stringify(rows));
  }

  private wrap<T>(data: T, message: string): GenericResponse<T> {
    return { data, success: true, message, timestamp: new Date().toISOString(), correlationId: crypto.randomUUID() };
  }
}
