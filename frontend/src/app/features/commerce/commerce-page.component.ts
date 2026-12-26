import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RfqApi } from '../../core/api/rfq.api';
import { AuthSessionService } from '../../core/auth/auth-session.service';

export type CommerceView = 'rfq-create' | 'rfq-list' | 'quotes' | 'cart' | 'checkout' | 'orders' | 'order-detail' | 'invoice' | 'disputes' | 'subscriptions' | 'usage' | 'split';
type RfqRecord = Record<string, unknown> & {
  id: string;
  name: string;
  status: string;
  owner: string;
  amount: number;
  updated: string;
  partNumber?: string;
  quantity?: number;
};

@Component({
  selector: 'app-commerce-page',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './commerce-page.component.html',
  styleUrl: './commerce-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommercePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly rfqApi = inject(RfqApi);
  private readonly authSession = inject(AuthSessionService);
  protected readonly view = signal<CommerceView>('rfq-list');
  protected readonly rfqs = signal<RfqRecord[]>([]);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly isSubmitting = signal(false);
  protected readonly rfqForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    partNumber: ['', [Validators.required, Validators.maxLength(120)]],
    quantity: [1, [Validators.required, Validators.min(1), Validators.max(1_000_000_000)]],
    dueDate: [''],
    notes: ['', Validators.maxLength(10_000)]
  });

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      const view = (data['view'] as CommerceView) ?? 'rfq-list';
      this.view.set(view);
      if (view === 'rfq-list') this.loadRfqs();
    });
    this.route.queryParamMap.subscribe(params => {
      const name = params.get('name');
      const partNumber = params.get('partNumber');
      if (name || partNumber) {
        this.rfqForm.patchValue({
          name: name ?? '',
          partNumber: partNumber ?? ''
        });
      }
    });
  }

  protected submitRfq(status: 'Open' | 'Draft' = 'Open'): void {
    this.error.set('');
    this.success.set('');
    if (this.rfqForm.invalid) {
      this.rfqForm.markAllAsTouched();
      return;
    }

    const values = this.rfqForm.getRawValue();
    const record: RfqRecord & { partNumber: string; quantity: number; dueDate: string; notes: string } = {
      id: `RFQ-${Date.now()}`,
      name: values.name.trim(),
      status,
      owner: this.authSession.currentUser()?.name ?? 'Buyer',
      amount: 0,
      updated: 'Just now',
      partNumber: values.partNumber.trim(),
      quantity: values.quantity,
      dueDate: values.dueDate,
      notes: values.notes
    };

    this.isSubmitting.set(true);
    this.rfqApi.create(record).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.success.set(status === 'Draft' ? 'RFQ draft saved.' : 'RFQ created and saved.');
        if (status === 'Open') void this.router.navigateByUrl('/rfq');
      },
      error: error => {
        this.isSubmitting.set(false);
        this.error.set(this.errorMessage(error));
      }
    });
  }

  private loadRfqs(): void {
    this.error.set('');
    this.rfqApi.list<RfqRecord>().subscribe({
      next: response => this.rfqs.set(response.data),
      error: error => this.error.set(this.errorMessage(error))
    });
  }

  protected errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      if (Array.isArray(message)) return message.join(', ');
      if (typeof message === 'string') return message;
      return error.message;
    }
    return error instanceof Error ? error.message : 'Unexpected error.';
  }
}
