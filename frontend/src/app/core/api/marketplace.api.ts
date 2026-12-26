import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, switchMap } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { LoadingIndicatorService } from '../services/loading-indicator.service';

export type MarketplaceResource = 'parts' | 'suppliers' | 'inventory' | 'rfqs';

@Injectable({ providedIn: 'root' })
export class MarketplaceApi {
  private readonly http = inject(HttpClient);
  private readonly loading = inject(LoadingIndicatorService);
  private readonly baseUrl = '/api/v1/marketplace';
  private readonly mockDataUrl = '/assets/mock-data/';

  list<T extends Record<string, unknown>>(
    resource: MarketplaceResource,
  ): Observable<GenericResponse<T[]>> {
    const request = this.initialize(resource).pipe(
      switchMap(() =>
        this.http.get<GenericResponse<T[]>>(`${this.baseUrl}/${resource}`),
      ),
      delay(500),
    );
    return this.loading.track(request);
  }

  create<T extends Record<string, unknown>>(
    resource: MarketplaceResource,
    record: T,
  ): Observable<GenericResponse<T>> {
    return this.loading.track(
      this.initialize(resource)
        .pipe(
          switchMap(() =>
            this.http.post<GenericResponse<T>>(
              `${this.baseUrl}/${resource}`,
              record,
            ),
          ),
          delay(500),
        ),
    );
  }

  update<T extends Record<string, unknown>>(
    resource: MarketplaceResource,
    id: string,
    changes: Partial<T>,
  ): Observable<GenericResponse<T | null>> {
    return this.loading.track(
      this.initialize(resource)
        .pipe(
          switchMap(() =>
            this.http.patch<GenericResponse<T | null>>(
              `${this.baseUrl}/${resource}/${encodeURIComponent(id)}`,
              changes,
            ),
          ),
          delay(500),
        ),
    );
  }

  delete(
    resource: MarketplaceResource,
    id: string,
  ): Observable<GenericResponse<boolean>> {
    return this.loading.track(
      this.initialize(resource)
        .pipe(
          switchMap(() =>
            this.http.delete<GenericResponse<boolean>>(
              `${this.baseUrl}/${resource}/${encodeURIComponent(id)}`,
            ),
          ),
          delay(500),
        ),
    );
  }

  private initialize(
    resource: MarketplaceResource,
  ): Observable<GenericResponse<{ initialized: boolean }>> {
    return this.http
      .get<Record<string, unknown>[]>(`${this.mockDataUrl}${resource}.json`)
      .pipe(
        switchMap(records =>
          this.http.post<GenericResponse<{ initialized: boolean }>>(
            `${this.baseUrl}/${resource}/initialize`,
            { records },
          ),
        ),
      );
  }
}
