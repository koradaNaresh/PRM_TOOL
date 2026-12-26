import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { MarketplaceApi } from './marketplace.api';
import { MockResourceApi } from './mock-resource.api';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class RfqApi {
  private readonly backend = inject(MarketplaceApi);
  private readonly mock = inject(MockResourceApi);
  list<T extends Record<string, unknown> = Record<string, unknown>>(): Observable<GenericResponse<T[]>> {
    return environment.useBackendApi
      ? this.backend.list<T>('rfqs')
      : this.mock.list<T>('rfqs');
  }
  create<T extends Record<string, unknown>>(rfq: T): Observable<GenericResponse<T>> {
    return environment.useBackendApi
      ? this.backend.create('rfqs', rfq)
      : this.mock.create('rfqs', rfq);
  }
  update<T extends Record<string, unknown>>(id: string, changes: Partial<T>): Observable<GenericResponse<T | null>> {
    return environment.useBackendApi
      ? this.backend.update<T>('rfqs', id, changes)
      : this.mock.update<T>('rfqs', id, changes);
  }
  delete(id: string): Observable<GenericResponse<boolean>> {
    return environment.useBackendApi
      ? this.backend.delete('rfqs', id)
      : this.mock.delete('rfqs', id);
  }
}
