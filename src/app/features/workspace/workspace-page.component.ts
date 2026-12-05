import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridApi, GridReadyEvent } from 'ag-grid-community';
import { MockResourceApi } from '../../core/api/mock-resource.api';
import { Subscription } from 'rxjs';
import { SpreadsheetExportAdapter } from '../../core/api/spreadsheet-export.adapter';

@Component({
  selector: 'app-workspace-page',
  imports: [AgGridAngular, RouterLink, ReactiveFormsModule],
  templateUrl: './workspace-page.component.html',
  styleUrls: ['./workspace-page.component.scss', './workspace-page.overrides.scss']
})
export class WorkspacePageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly mockApi = inject(MockResourceApi);
  private readonly spreadsheetExport = inject(SpreadsheetExportAdapter);
  protected title = 'Workspace';
  protected section = 'Workspace';
  protected entity = 'Records';
  protected readonly query = signal('');
  protected readonly selectedCount = signal(0);
  protected readonly toast = signal('');
  protected readonly columnsOpen = signal(false);
  protected rfqForm!: ReturnType<FormBuilder['group']>;
  protected rows: Record<string, unknown>[] = [];
  protected columns: ColDef[] = [];
  private gridApi?: GridApi;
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

  protected onGridReady(event: GridReadyEvent): void {
    this.gridApi = event.api;
    event.api.setGridOption('rowData', this.rows);
    const saved = localStorage.getItem(`prm-grid-${this.entity.toLowerCase().replaceAll(' ', '-')}`);
    if (saved) {
      try { event.api.applyColumnState({ state: JSON.parse(saved), applyOrder: true }); } catch { localStorage.removeItem(`prm-grid-${this.entity.toLowerCase().replaceAll(' ', '-')}`); }
    }
  }

  protected onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
    this.gridApi?.setGridOption('quickFilterText', value);
  }

  protected addRecord(): void {
    const row = { id: `PRM-${Math.floor(1000 + Math.random() * 8999)}`, name: `New ${this.entity.slice(0, -1)}`, status: 'Draft', owner: 'Jordan Davis', updated: 'Just now' };
    this.rows = [row, ...this.rows];
    this.viewCache.set(this.resourceKey(), this.rows);
    this.gridApi?.applyTransaction({ add: [row], addIndex: 0 });
    this.mockApi.create(this.resourceKey(), row).subscribe(() => this.notify('New record added. Inline edit any cell to update it.'));
  }

  protected createRfq(): void {
    if (this.rfqForm.invalid) { this.rfqForm.markAllAsTouched(); return; }
    const values = this.rfqForm.getRawValue();
    const record = { id: `RFQ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`, name: String(values['title']), status: 'Open', owner: 'Jordan Davis', amount: 0, updated: 'Just now', partNumber: values['partNumber'], quantity: values['quantity'], dueDate: values['deliveryDate'], notes: values['notes'] };
    this.mockApi.create('rfqs', record).subscribe(() => void this.router.navigateByUrl('/rfq/quotes'));
  }

  protected removeSelected(): void {
    if (!this.gridApi) return;
    const selected = this.gridApi.getSelectedRows();
    if (!selected.length) { this.notify('Select at least one row to remove.'); return; }
    this.gridApi.applyTransaction({ remove: selected });
    this.rows = this.rows.filter(row => !selected.includes(row));
    this.viewCache.set(this.resourceKey(), this.rows);
    selected.forEach(row => this.mockApi.delete(this.resourceKey(), String(row['id'])).subscribe());
    this.selectedCount.set(0);
    this.notify(`${selected.length} record${selected.length === 1 ? '' : 's'} removed.`);
  }

  protected onSelectionChanged(): void {
    this.selectedCount.set(this.gridApi?.getSelectedRows().length ?? 0);
  }

  protected saveView(): void {
    if (!this.gridApi) return;
    localStorage.setItem(`prm-grid-${this.entity.toLowerCase().replaceAll(' ', '-')}`, JSON.stringify(this.gridApi.getColumnState()));
    this.notify('Your grid view has been saved.');
  }

  protected toggleColumns(): void { this.columnsOpen.update(value => !value); }

  protected setColumnVisible(column: ColDef, event: Event): void {
    if (!column.field || column.field === 'id') return;
    this.gridApi?.setColumnsVisible([column.field], (event.target as HTMLInputElement).checked);
  }

  protected isColumnVisible(column: ColDef): boolean {
    if (column.field === 'id') return true;
    return this.gridApi?.getColumnState().find(state => state.colId === column.field)?.hide !== true;
  }

  protected exportCsv(): void {
    this.gridApi?.exportDataAsCsv({ fileName: `prm-${this.entity.toLowerCase().replaceAll(' ', '-')}.csv` });
  }

  protected exportExcel(): void {
    if (!this.gridApi) return;
    const records = Array.from({ length: this.gridApi.getDisplayedRowCount() }, (_, index) => this.gridApi?.getDisplayedRowAtIndex(index)?.data).filter(Boolean);
    this.spreadsheetExport.download(records as Record<string, unknown>[], `prm-${this.entity.toLowerCase().replaceAll(' ', '-')}.xlsx`);
  }

  protected onCellValueChanged(event: { data: Record<string, unknown> }): void {
    const id = String(event.data['id'] ?? '');
    if (id) {
      this.viewCache.set(this.resourceKey(), [...this.rows]);
      this.mockApi.update(this.resourceKey(), id, event.data).subscribe();
    }
  }

  private loadRows(): void {
    this.columns = this.buildColumns();
    this.rows = this.buildRows();
    this.mockApi.list(this.resourceKey(), this.viewCache.get(this.resourceKey()) ?? this.rows).subscribe(response => {
      this.rows = response.data;
      this.gridApi?.setGridOption('rowData', this.rows);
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

  private buildColumns(): ColDef[] {
    const title = this.entity;
    return [
      { field: 'id', headerName: 'ID', minWidth: 115, maxWidth: 140, checkboxSelection: true, headerCheckboxSelection: true, editable: false },
      { field: 'name', headerName: title.endsWith('s') ? title.slice(0, -1) : title, minWidth: 190 },
      { field: 'status', minWidth: 125, cellClassRules: { 'status-active': "value === 'Active' || value === 'Delivered' || value === 'Paid'", 'status-pending': "value === 'Pending' || value === 'In review' || value === 'Processing'", 'status-alert': "value === 'Open' || value === 'Low stock' || value === 'Unread'" } },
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
