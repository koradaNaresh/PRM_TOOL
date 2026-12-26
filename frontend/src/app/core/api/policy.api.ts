import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { MockResourceApi } from './mock-resource.api';

@Injectable({ providedIn: 'root' })
export class PolicyApi {
  private readonly api = inject(MockResourceApi);
  list<T extends Record<string, unknown> = Record<string, unknown>>(): Observable<GenericResponse<T[]>> { return this.api.list<T>('policies'); }
  create<T extends Record<string, unknown>>(policy: T): Observable<GenericResponse<T>> { return this.api.create('policies', policy); }
  update<T extends Record<string, unknown>>(id: string, changes: Partial<T>): Observable<GenericResponse<T | null>> { return this.api.update<T>('policies', id, changes); }
}
