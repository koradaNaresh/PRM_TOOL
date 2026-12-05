import { Component, inject } from '@angular/core';
import { ErrorBoundaryService } from './error-boundary.service';

@Component({
  selector: 'app-error-boundary',
  standalone: true,
  template: `@if (boundary.error(); as error) {<div class="error-overlay" role="alertdialog" aria-modal="true"><section class="error-card"><span class="error-icon">!</span><p class="error-eyebrow">UNEXPECTED ERROR</p><h2>Something didn’t go as planned</h2><p class="error-message">{{ error.message }}</p><small>Correlation ID: {{ error.correlationId }}</small><div class="error-actions"><button type="button" (click)="dismiss()">Dismiss</button><button type="button" class="retry" (click)="retry()">Retry</button></div></section></div>}<style>.error-overlay{position:fixed;inset:0;z-index:1000;background:#11192380;display:grid;place-items:center;padding:20px;font-family:Inter,Arial,sans-serif}.error-card{background:white;border-radius:12px;padding:27px;width:min(410px,100%);box-shadow:0 20px 60px #10182733;color:#202939}.error-icon{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#fff0f0;color:#e5484d;font-size:20px;font-weight:800}.error-eyebrow{font-size:9px;letter-spacing:1px;color:#e5484d;font-weight:800;margin:18px 0 7px}.error-card h2{font-size:20px;margin:0 0 9px}.error-message{font-size:12px;color:#647080}.error-card small{font-size:9px;color:#929ba7}.error-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:22px}.error-actions button{border:1px solid #e6e9ed;background:white;border-radius:6px;padding:8px 13px;font-size:10px;cursor:pointer}.error-actions .retry{background:#ff6a00;border-color:#ff6a00;color:white}</style>`
})
export class ErrorBoundaryComponent {
  protected readonly boundary = inject(ErrorBoundaryService);
  protected dismiss(): void { this.boundary.clear(); }
  protected retry(): void { this.boundary.clear(); if (typeof location !== 'undefined') location.reload(); }
}
