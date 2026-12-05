import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { MockResourceApi } from './mock-resource.api';

export interface PartRecord extends Record<string, unknown> { id: string; name: string; status: string; manufacturer: string; }
@Injectable({ providedIn: 'root' })
export class PartsApi {
  private readonly api = inject(MockResourceApi);
  list(): Observable<GenericResponse<PartRecord[]>> { return this.api.list<PartRecord>('parts'); }
  create(part: PartRecord): Observable<GenericResponse<PartRecord>> { return this.api.create('parts', part); }
  update(id: string, changes: Partial<PartRecord>): Observable<GenericResponse<PartRecord | null>> { return this.api.update('parts', id, changes); }
  delete(id: string): Observable<GenericResponse<boolean>> { return this.api.delete('parts', id); }
}
