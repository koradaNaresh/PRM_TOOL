import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ColDef, ColGroupDef } from 'ag-grid-community';
import { DataGridComponent } from '../../shared/ag-grid/data-grid.component';
import { MockResourceApi } from '../../core/api/mock-resource.api';
import { Subscription } from 'rxjs';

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
    const row = { id: `PRM-${Math.floor(1000 + Math.random() * 8999)}`, name: `New ${this.entity.slice(0, -1)}`, status: 'Draft', owner: 'Jordan Davis', updated: 'Just now' };
    this.rows.update(rows => [row, ...rows]);
    this.viewCache.set(this.resourceKey(), this.rows());
    this.mockApi.create(this.resourceKey(), row).subscribe(() => this.notify('New record added. Inline edit any cell to update it.'));
  }

  protected createRfq(): void {
    if (this.rfqForm.invalid) { this.rfqForm.markAllAsTouched(); return; }
    const values = this.rfqForm.getRawValue();
    const record = { id: `RFQ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`, name: String(values['title']), status: 'Open', owner: 'Jordan Davis', amount: 0, updated: 'Just now', partNumber: values['partNumber'], quantity: values['quantity'], dueDate: values['deliveryDate'], notes: values['notes'] };
    this.mockApi.create('rfqs', record).subscribe(() => void this.router.navigateByUrl('/rfq/quotes'));
  }

  protected removeSelected(): void {
    const selected = this.selectedRecords();
    if (!selected.length) { this.notify('Select at least one row to remove.'); return; }
    this.rows.update(rows => rows.filter(row => !selected.includes(row)));
    this.viewCache.set(this.resourceKey(), this.rows());
    selected.forEach(row => this.mockApi.delete(this.resourceKey(), String(row['id'])).subscribe());
    this.selectedCount.set(0);
    this.selectedRecords.set([]);
    this.notify(`${selected.length} record${selected.length === 1 ? '' : 's'} removed.`);
  }

  protected onSelectionChanged(selected: Record<string, unknown>[]): void {
    this.selectedRecords.set(selected);
    this.selectedCount.set(selected.length);
  }

  protected onCellValueChanged(data: Record<string, unknown>): void {
    const id = String(data['id'] ?? '');
    if (id) {
      this.viewCache.set(this.resourceKey(), [...this.rows()]);
      this.mockApi.update(this.resourceKey(), id, data).subscribe();
    }
  }

  private loadRows(): void {
    this.selectedRecords.set([]);
    this.selectedCount.set(0);
    this.columns = this.buildColumns();
    this.rows.set(this.buildRows());
    this.mockApi.list(this.resourceKey(), this.viewCache.get(this.resourceKey()) ?? this.rows()).subscribe(response => {
      this.rows.set(response.data);
    });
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
      { headerName: 'Record', groupId: 'record', marryChildren: true, children: [
        { field: 'id', headerName: 'ID', minWidth: 115, maxWidth: 140, editable: false },
        { field: 'name', headerName: title.endsWith('s') ? title.slice(0, -1) : title, minWidth: 190 }
      ] },
      { headerName: 'Workflow', groupId: 'workflow', marryChildren: true, children: [
        { field: 'status', minWidth: 125, cellClassRules: { 'status-active': "value === 'Active' || value === 'Delivered' || value === 'Paid'", 'status-pending': "value === 'Pending' || value === 'In review' || value === 'Processing'", 'status-alert': "value === 'Open' || value === 'Low stock' || value === 'Unread'" } },
        { field: 'owner', headerName: 'Owner', minWidth: 140 }
      ] },
      { headerName: 'Commercial & activity', groupId: 'commercial', marryChildren: true, children: [
        { field: 'amount', headerName: 'Amount', minWidth: 120, valueFormatter: (params: { value: number }) => params.value ? `$${Number(params.value).toLocaleString()}` : '—' },
        { field: 'updated', headerName: 'Last updated', minWidth: 130 }
      ] }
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
