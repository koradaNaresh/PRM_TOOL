import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { MockResourceApi } from './mock-resource.api';

@Injectable({ providedIn: 'root' })
export class RfqApi {
  private readonly api = inject(MockResourceApi);
  list<T extends Record<string, unknown> = Record<string, unknown>>(): Observable<GenericResponse<T[]>> { return this.api.list<T>('rfqs'); }
  create<T extends Record<string, unknown>>(rfq: T): Observable<GenericResponse<T>> { return this.api.create('rfqs', rfq); }
}
