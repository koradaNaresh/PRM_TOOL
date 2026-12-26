import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { MarketplaceApi } from './marketplace.api';
import { MockResourceApi } from './mock-resource.api';
import { environment } from '../../../environments/environment';

export interface PartRecord extends Record<string, unknown> {
  id: string;
  name: string;
  status: string;
  manufacturer?: string;
  amount?: number;
  owner?: string;
  updated?: string;
}
@Injectable({ providedIn: 'root' })
export class PartsApi {
  private readonly backend = inject(MarketplaceApi);
  private readonly mock = inject(MockResourceApi);
  list(): Observable<GenericResponse<PartRecord[]>> {
    return environment.useBackendApi
      ? this.backend.list<PartRecord>('parts')
      : this.mock.list<PartRecord>('parts');
  }
  create(part: PartRecord): Observable<GenericResponse<PartRecord>> {
    return environment.useBackendApi
      ? this.backend.create('parts', part)
      : this.mock.create('parts', part);
  }
  update(id: string, changes: Partial<PartRecord>): Observable<GenericResponse<PartRecord | null>> {
    return environment.useBackendApi
      ? this.backend.update('parts', id, changes)
      : this.mock.update('parts', id, changes);
  }
  delete(id: string): Observable<GenericResponse<boolean>> {
    return environment.useBackendApi
      ? this.backend.delete('parts', id)
      : this.mock.delete('parts', id);
  }
}
