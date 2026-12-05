import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GenericResponse } from '../models/generic-response';
import { MockResourceApi } from './mock-resource.api';

@Injectable({ providedIn: 'root' })
export class AnalyticsApi {
  private readonly api = inject(MockResourceApi);
  getOverview<T extends Record<string, unknown> = Record<string, unknown>>(): Observable<GenericResponse<T[]>> { return this.api.list<T>('analytics'); }
}
