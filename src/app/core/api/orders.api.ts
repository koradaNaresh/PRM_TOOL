import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { MockResourceApi } from './mock-resource.api';

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly api = inject(MockResourceApi);
  list<T extends Record<string, unknown> = Record<string, unknown>>(): Observable<GenericResponse<T[]>> { return this.api.list<T>('orders'); }
  create<T extends Record<string, unknown>>(order: T): Observable<GenericResponse<T>> { return this.api.create('orders', order); }
  update<T extends Record<string, unknown>>(id: string, changes: Partial<T>): Observable<GenericResponse<T | null>> { return this.api.update<T>('orders', id, changes); }
  delete(id: string): Observable<GenericResponse<boolean>> { return this.api.delete('orders', id); }
}
