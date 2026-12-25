import { Injectable, computed, signal } from '@angular/core';
import { Observable, defer, finalize } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoadingIndicatorService {
  private readonly pendingOperations = signal(0);
  readonly isLoading = computed(() => this.pendingOperations() > 0);

  track<T>(operation: Observable<T>): Observable<T> {
    return defer(() => {
      this.pendingOperations.update(count => count + 1);
      return operation.pipe(
        finalize(() => this.pendingOperations.update(count => count - 1))
      );
    });
  }
}
