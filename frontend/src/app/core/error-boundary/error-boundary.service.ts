import { Injectable, signal } from '@angular/core';

export interface BoundaryError { message: string; correlationId: string; }

@Injectable({ providedIn: 'root' })
export class ErrorBoundaryService {
  readonly error = signal<BoundaryError | null>(null);
  show(error: unknown): void {
    const correlationId = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `prm-${Date.now()}`;
    const message = error instanceof Error ? error.message : 'An unexpected error occurred.';
    console.error(`[PRM ${correlationId}]`, error);
    this.error.set({ message, correlationId });
  }
  clear(): void { this.error.set(null); }
}
