import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ColDef, ColGroupDef } from 'ag-grid-community';
import { DataGridComponent } from '../../shared/ag-grid/data-grid.component';
import { MockResourceApi } from '../../core/api/mock-resource.api';
import { forkJoin, Observable, Subscription } from 'rxjs';
import { GenericResponse } from '../../core/models/generic-response';
import { MarketplaceApi, MarketplaceResource } from '../../core/api/marketplace.api';
import { environment } from '../../../environments/environment';

type WorkspaceColumn = ColDef<Record<string, unknown>> | ColGroupDef<Record<string, unknown>>;

@Component({
  selector: 'app-workspace-page',
  imports: [DataGridComponent, RouterLink, ReactiveFormsModule],
  templateUrl: './workspace-page.component.html',
  styleUrls: ['./workspace-page.component.scss', './workspace-page.overrides.scss']
})
export class WorkspacePageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly mockApi = inject(MockResourceApi);
  private readonly marketplaceApi = inject(MarketplaceApi);
  protected title = 'Workspace';
  protected section = 'Workspace';
  protected entity = 'Records';
  protected readonly selectedCount = signal(0);
  protected readonly selectedRecords = signal<Record<string, unknown>[]>([]);
  protected readonly toast = signal('');
  protected rfqForm!: ReturnType<FormBuilder['group']>;
  protected readonly rows = signal<Record<string, unknown>[]>([]);
  protected columns: WorkspaceColumn[] = [];
  protected readonly defaultColDef: ColDef = { sortable: true, filter: true, resizable: true, editable: true, flex: 1, minWidth: 120 };
  protected get addLabel(): string {
    const resource = this.resourceKey();
    if (resource === 'parts') return 'part';
    if (resource === 'suppliers') return 'supplier';
    if (resource === 'inventory') return 'inventory item';
    return this.entity.endsWith('s') ? this.entity.slice(0, -1).toLowerCase() : this.entity.toLowerCase();
  }

  private readonly viewCache = new Map<string, Record<string, unknown>[]>();
  private readonly navSubscription = new Subscription();

  constructor() {
    this.rfqForm = this.formBuilder.group({ title: ['', Validators.required], partNumber: ['', Validators.required], quantity: [1, [Validators.required, Validators.min(1)]], deliveryDate: ['', Validators.required], notes: [''] });
  }

  ngOnDestroy(): void { this.navSubscription.unsubscribe(); }

  ngOnInit(): void {
    this.navSubscription.add(this.route.data.subscribe(data => {
      this.title = String(data['title'] ?? 'Workspace');
      this.section = String(data['section'] ?? 'Workspace');
      this.entity = String(data['entity'] ?? 'Records');
      this.loadRows();
    }));
  }

  protected addRecord(): void {
    const row = { id: `PRM-${Math.floor(1000 + Math.random() * 8999)}`, name: `New ${this.addLabel}`, status: 'Draft', owner: 'Jordan Davis', updated: 'Just now' };
    const resource = this.resourceKey();
    this.createRecord(resource, row).subscribe({
      next: response => {
        this.rows.update(rows => [response.data, ...rows]);
        this.viewCache.set(resource, this.rows());
        this.notify('New record added. Inline edit any cell to update it.');
      },
      error: error => this.notify(`Could not add record: ${this.errorMessage(error)}`)
    });
  }

  protected createRfq(): void {
    if (this.rfqForm.invalid) { this.rfqForm.markAllAsTouched(); return; }
    const values = this.rfqForm.getRawValue();
    const record = { id: `RFQ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`, name: String(values['title']), status: 'Open', owner: 'Jordan Davis', amount: 0, updated: 'Just now', partNumber: values['partNumber'], quantity: values['quantity'], dueDate: values['deliveryDate'], notes: values['notes'] };
    this.createRecord('rfqs', record).subscribe({
      next: () => void this.router.navigateByUrl('/rfq/quotes'),
      error: error => this.notify(`Could not create RFQ: ${this.errorMessage(error)}`)
    });
  }

  protected removeSelected(): void {
    const selected = this.selectedRecords();
    if (!selected.length) { this.notify('Select at least one row to remove.'); return; }
    const resource = this.resourceKey();
    forkJoin(selected.map(row => this.deleteRecord(resource, String(row['id'])))).subscribe({
      next: responses => {
        if (responses.some(response => !response.data)) {
          this.loadRows();
          this.notify('Some records were not found and could not be removed.');
          return;
        }
        this.rows.update(rows => rows.filter(row => !selected.includes(row)));
        this.viewCache.set(resource, this.rows());
        this.selectedCount.set(0);
        this.selectedRecords.set([]);
        this.notify(`${selected.length} record${selected.length === 1 ? '' : 's'} removed.`);
      },
      error: error => this.notify(`Could not remove records: ${this.errorMessage(error)}`)
    });
  }

  protected onSelectionChanged(selected: Record<string, unknown>[]): void {
    this.selectedRecords.set(selected);
    this.selectedCount.set(selected.length);
  }

  protected onCellValueChanged(data: Record<string, unknown>): void {
    const id = String(data['id'] ?? '');
    if (id) {
      const resource = this.resourceKey();
      this.updateRecord(resource, id, data).subscribe({
        next: response => {
          if (!response.data) {
            this.loadRows();
            this.notify('Record no longer exists.');
            return;
          }
          this.rows.update(rows => rows.map(row => String(row['id']) === id ? response.data! : row));
          this.viewCache.set(resource, this.rows());
        },
        error: error => {
          this.loadRows();
          this.notify(`Could not save changes: ${this.errorMessage(error)}`);
        }
      });
    }
  }

  private loadRows(): void {
    this.selectedRecords.set([]);
    this.selectedCount.set(0);
    this.columns = this.buildColumns();
    const resource = this.resourceKey();
    this.rows.set(this.isMarketplaceResource(resource) ? [] : this.buildRows());
    this.listRecords(resource, this.viewCache.get(resource) ?? this.rows()).subscribe({
      next: response => this.rows.set(response.data),
      error: error => this.notify(`Could not load ${resource}: ${this.errorMessage(error)}`)
    });
  }

  private listRecords(
    resource: string,
    fallback: Record<string, unknown>[]
  ): Observable<GenericResponse<Record<string, unknown>[]>> {
    return this.isMarketplaceResource(resource)
      ? this.marketplaceApi.list<Record<string, unknown>>(resource)
      : this.mockApi.list(resource, fallback);
  }

  private createRecord(
    resource: string,
    record: Record<string, unknown>
  ): Observable<GenericResponse<Record<string, unknown>>> {
    return this.isMarketplaceResource(resource)
      ? this.marketplaceApi.create(resource, record)
      : this.mockApi.create(resource, record);
  }

  private updateRecord(
    resource: string,
    id: string,
    changes: Partial<Record<string, unknown>>
  ): Observable<GenericResponse<Record<string, unknown> | null>> {
    return this.isMarketplaceResource(resource)
      ? this.marketplaceApi.update(resource, id, changes)
      : this.mockApi.update(resource, id, changes);
  }

  private deleteRecord(
    resource: string,
    id: string
  ): Observable<GenericResponse<boolean>> {
    return this.isMarketplaceResource(resource)
      ? this.marketplaceApi.delete(resource, id)
      : this.mockApi.delete(resource, id);
  }

  private isMarketplaceResource(resource: string): resource is MarketplaceResource {
    return environment.useBackendApi &&
      ['parts', 'suppliers', 'inventory', 'rfqs'].includes(resource);
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      if (Array.isArray(message)) return message.join(', ');
      if (typeof message === 'string') return message;
      return error.message;
    }
    return error instanceof Error ? error.message : 'Unexpected error.';
  }

  private resourceKey(): string {
    const value = `${this.entity} ${this.title}`.toLowerCase();
    if (value.includes('part') || value.includes('listing') || value.includes('cart')) return 'parts';
    if (value.includes('supplier')) return 'suppliers';
    if (value.includes('order') || value.includes('fulfillment') || value.includes('checkout')) return 'orders';
    if (value.includes('invoice')) return 'invoices';
    if (value.includes('rfq')) return 'rfqs';
    if (value.includes('quote')) return 'quotes';
    if (value.includes('relationship')) return 'relationships';
    if (value.includes('policy')) return 'policies';
    if (value.includes('inventory') || value.includes('shipment') || value.includes('shipping')) return 'inventory';
    if (value.includes('payout')) return 'payouts';
    if (value.includes('subscription')) return 'subscriptions';
    if (value.includes('usage') || value.includes('billing')) return 'usage';
    if (value.includes('dispute')) return 'disputes';
    if (value.includes('message') || value.includes('conversation')) return 'messages';
    if (value.includes('organization') || value.includes('team')) return 'users';
    return 'analytics';
  }

  private buildColumns(): WorkspaceColumn[] {
    const title = this.entity;
    return [
      { field: 'id', headerName: 'ID', minWidth: 115, maxWidth: 140, editable: false },
      { field: 'name', headerName: title.endsWith('s') ? title.slice(0, -1) : title, minWidth: 190 },
      { field: 'status', headerName: 'Status', minWidth: 125, cellRenderer: (params: { value: unknown }) => {
        const value = String(params.value ?? '');
        const tone = ['Active', 'Delivered', 'Paid'].includes(value) ? 'active'
          : ['Pending', 'In review', 'Processing'].includes(value) ? 'pending'
          : ['Open', 'Low stock', 'Unread'].includes(value) ? 'alert'
          : 'draft';
        return `<span class="status-${tone}">${value}</span>`;
      } },
      { field: 'owner', headerName: 'Owner', minWidth: 140 },
      { field: 'amount', headerName: 'Amount', minWidth: 120, valueFormatter: (params: { value: number }) => params.value ? `$${Number(params.value).toLocaleString()}` : '—' },
      { field: 'updated', headerName: 'Last updated', minWidth: 130 }
    ];
  }

  private buildRows(): Record<string, unknown>[] {
    const labels = ['Apex Manufacturing', 'Northstar Robotics', 'Vertex Components', 'Meridian Controls', 'Pioneer Industrial', 'Summit Electronics', 'BluePeak Systems', 'Atlas Motion'];
    const statuses = ['Active', 'In review', 'Processing', 'Active', 'Pending', 'Active', 'Shipped', 'Draft'];
    return labels.map((name, index) => ({ id: `${this.entity.slice(0, 3).toUpperCase()}-${4821 + index}`, name, status: statuses[index], owner: ['Jordan Davis', 'Mia Chen', 'Alex Morgan', 'Sam Patel'][index % 4], amount: [12480, 8240, 4610, 2950, 9160, 3780, 6420, 1850][index], updated: `${index + 2}h ago` }));
  }

  protected notify(message: string): void {
    this.toast.set(message);
    globalThis.setTimeout(() => this.toast.set(''), 2800);
  }
}
