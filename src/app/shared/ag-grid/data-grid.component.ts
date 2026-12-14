import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnDestroy, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AgGridAngular } from 'ag-grid-angular';
import {
  CellValueChangedEvent,
  ColDef,
  ColGroupDef,
  AllCommunityModule,
  GridApi,
  GridOptions,
  GridReadyEvent,
  Module,
  ModuleRegistry,
  RowClickedEvent,
  SelectionChangedEvent
} from 'ag-grid-community';
import { PdfExportAdapter } from '../../core/api/pdf-export.adapter';
import { SpreadsheetExportAdapter } from '../../core/api/spreadsheet-export.adapter';
import { UserPreferencesService } from '../../core/services/user-preferences.service';

type GridColumn = ColDef<Record<string, unknown>> | ColGroupDef<Record<string, unknown>>;

ModuleRegistry.registerModules([AllCommunityModule]);

@Component({
  selector: 'app-data-grid',
  imports: [AgGridAngular, CommonModule],
  templateUrl: './data-grid.component.html',
  styleUrl: './data-grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataGridComponent implements OnDestroy {
  private readonly spreadsheetExport = inject(SpreadsheetExportAdapter);
  private readonly pdfExport = inject(PdfExportAdapter);
  private readonly preferences = inject(UserPreferencesService);
  protected readonly isRtl = computed(() => this.preferences.direction() === 'rtl');
  protected readonly pinnedSide = computed(() => this.isRtl() ? 'right' : 'left');
  readonly rowData = input.required<Record<string, unknown>[]>();
  readonly columnDefs = input.required<GridColumn[]>();
  readonly gridKey = input.required<string>();
  readonly pageSize = input(10);
  readonly enterpriseFeatures = input(false);
  readonly extraModules = input<Module[]>([]);
  readonly defaultColDef = input<ColDef<Record<string, unknown>>>({ sortable: true, filter: true, floatingFilter: false, resizable: true, editable: true, minWidth: 120, flex: 1 });

  readonly gridReady = output<GridReadyEvent<Record<string, unknown>>>();
  readonly selectionChanged = output<Record<string, unknown>[]>();
  readonly cellValueChanged = output<Record<string, unknown>>();
  readonly rowViewed = output<Record<string, unknown>>();
  readonly featureUnavailable = output<string>();

  protected readonly query = signal('');
  protected readonly selectedCount = signal(0);
  protected readonly columnsMenuOpen = signal(false);
  protected readonly detailsOpen = signal(true);
  protected readonly pivotMode = signal(false);
  protected readonly groupingMode = signal(false);
  protected readonly notice = signal('');
  protected readonly detailRecord = signal<Record<string, unknown> | null>(null);
  protected readonly leafColumns = computed<ColDef<Record<string, unknown>>[]>(() => this.columnDefs().flatMap(column => this.flattenColumns(column)));
  protected readonly activeDefaultColDef = computed<ColDef<Record<string, unknown>>>(() => ({
    ...this.defaultColDef(),
    enableRowGroup: this.enterpriseFeatures(),
    enablePivot: this.enterpriseFeatures(),
    enableValue: this.enterpriseFeatures()
  }));
  protected readonly gridOptions: GridOptions<Record<string, unknown>> = {
    theme: 'legacy',
    animateRows: true,
    ensureDomOrder: true,
    suppressCellFocus: false,
    enableCellTextSelection: true,
    rowSelection: { mode: 'multiRow', checkboxes: true, headerCheckbox: true, enableClickSelection: true },
    pagination: true,
    paginationPageSizeSelector: [8, 15, 30],
    tooltipShowDelay: 400
  };

  private api?: GridApi<Record<string, unknown>>;
  private noticeTimer?: ReturnType<typeof setTimeout>;

  private readonly gridKeyEffect = effect(() => {
    this.gridKey();
    if (!this.api) return;
    this.api.deselectAll();
    this.detailRecord.set(null);
    const savedState = this.readSavedState();
    if (savedState) this.api.applyColumnState({ state: savedState, applyOrder: true });
    else this.api.resetColumnState();
  });

  ngOnDestroy(): void {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
  }

  protected onGridReady(event: GridReadyEvent<Record<string, unknown>>): void {
    this.api = event.api;
    const savedState = this.readSavedState();
    if (savedState) event.api.applyColumnState({ state: savedState, applyOrder: true });
    if (this.query()) event.api.setGridOption('quickFilterText', this.query());
    this.gridReady.emit(event);
  }

  protected onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
    this.api?.setGridOption('quickFilterText', value);
  }

  protected onSelection(event: SelectionChangedEvent<Record<string, unknown>>): void {
    const selected = event.api.getSelectedRows();
    this.selectedCount.set(selected.length);
    this.selectionChanged.emit(selected);
  }

  protected onCellEdit(event: CellValueChangedEvent<Record<string, unknown>>): void {
    if (event.data) this.cellValueChanged.emit(event.data);
  }

  protected onRowClicked(event: RowClickedEvent<Record<string, unknown>>): void {
    if (!event.data) return;
    this.detailRecord.set(event.data);
    this.rowViewed.emit(event.data);
  }

  protected toggleColumnMenu(): void {
    this.columnsMenuOpen.update(open => !open);
  }

  protected isColumnVisible(column: ColDef<Record<string, unknown>>): boolean {
    if (!column.colId && !column.field) return true;
    const id = column.colId ?? column.field!;
    return this.api?.getColumnState().find(state => state.colId === id)?.hide !== true;
  }

  protected setColumnVisible(column: ColDef<Record<string, unknown>>, event: Event): void {
    const id = column.colId ?? column.field;
    if (!id) return;
    this.api?.setColumnsVisible([id], (event.target as HTMLInputElement).checked);
  }

  protected isColumnPinned(column: ColDef<Record<string, unknown>>): boolean {
    const id = column.colId ?? column.field;
    const pinned = !!id && this.api?.getColumnState().find(state => state.colId === id)?.pinned;
    return pinned === 'left' || pinned === 'right';
  }

  protected toggleFrozenColumn(column: ColDef<Record<string, unknown>>): void {
    const id = column.colId ?? column.field;
    if (!id) return;
    this.api?.applyColumnState({ state: [{ colId: id, pinned: this.isColumnPinned(column) ? null : this.pinnedSide() }] });
  }

  protected saveView(): void {
    if (!this.api || typeof localStorage === 'undefined') return;
    localStorage.setItem(this.storageKey(), JSON.stringify(this.api.getColumnState()));
    this.showNotice('Column order, visibility, and frozen columns saved.');
  }

  protected exportCsv(): void {
    this.api?.exportDataAsCsv({ fileName: this.filename('csv'), exportedRows: 'filteredAndSorted' });
  }

  protected exportExcel(): void {
    const { headers, rows } = this.getExportData();
    this.spreadsheetExport.download(rows.map(row => Object.fromEntries(headers.map((header, index) => [header, row[index]]))), this.filename('xlsx'));
  }

  protected async exportPdf(): Promise<void> {
    const { headers, rows } = this.getExportData();
    await this.pdfExport.download(headers, rows, this.gridKey(), this.filename('pdf'), this.isRtl());
  }

  protected toggleEnterpriseFeature(feature: 'pivot' | 'grouping' | 'master-detail'): void {
    if (feature === 'master-detail') {
      this.detailsOpen.update(value => !value);
      return;
    }
    if (!this.enterpriseFeatures()) {
      const message = `${this.featureName(feature)} requires an AG Grid Enterprise license. Community-safe details and exports remain available.`;
      this.showNotice(message);
      this.featureUnavailable.emit(feature);
      return;
    }

    if (!this.api) return;
    if (feature === 'pivot') {
      this.pivotMode.update(value => !value);
      this.api.setGridOption('pivotMode', this.pivotMode());
    } else if (feature === 'grouping') {
      this.groupingMode.update(value => !value);
      this.api.setGridOption('rowGroupPanelShow', this.groupingMode() ? 'always' : 'never');
    }
  }

  protected get modules(): Module[] { return this.extraModules(); }

  protected closeDetails(): void {
    this.detailRecord.set(null);
  }

  protected detailEntries(record: Record<string, unknown>): [string, string][] {
    return Object.entries(record).map(([key, value]) => [this.humanize(key), this.displayValue(value)]);
  }

  protected columnLabel(column: ColDef<Record<string, unknown>>): string {
    return String(column.headerName ?? column.field ?? column.colId ?? 'Column');
  }

  protected isGroup(column: GridColumn): column is ColGroupDef<Record<string, unknown>> {
    return 'children' in column;
  }

  private flattenColumns(column: GridColumn): ColDef<Record<string, unknown>>[] {
    return this.isGroup(column) ? column.children.flatMap(child => this.flattenColumns(child)) : [column];
  }

  private getExportData(): { headers: string[]; rows: unknown[][] } {
    const api = this.api;
    if (!api) return { headers: [], rows: [] };
    const visibleColumns = api.getAllDisplayedColumns().filter(column => column.getColDef().field !== '__selection__');
    const headers = visibleColumns.map(column => String(column.getColDef().headerName ?? column.getColDef().field ?? column.getColId()));
    const rows: unknown[][] = [];
    api.forEachNodeAfterFilterAndSort(node => {
      if (!node.data) return;
      rows.push(visibleColumns.map(column => {
        const field = column.getColDef().field;
        return field ? this.readField(node.data!, field) : '';
      }));
    });
    return { headers, rows };
  }

  private readField(record: Record<string, unknown>, path: string): unknown {
    return path.split('.').reduce<unknown>((current, key) => current && typeof current === 'object' ? (current as Record<string, unknown>)[key] : undefined, record);
  }

  private readSavedState(): ReturnType<GridApi<Record<string, unknown>>['getColumnState']> | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const saved = localStorage.getItem(this.storageKey());
      return saved ? JSON.parse(saved) as ReturnType<GridApi<Record<string, unknown>>['getColumnState']> : null;
    } catch {
      localStorage.removeItem(this.storageKey());
      return null;
    }
  }

  private storageKey(): string { return `prm-grid-${this.gridKey().toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}`; }
  private filename(extension: string): string { return `${this.storageKey().replace('prm-grid-', 'prm-')}.${extension}`; }
  private featureName(feature: string): string { return feature === 'master-detail' ? 'Master/detail expansion' : feature === 'pivot' ? 'Pivot mode' : 'Row grouping'; }
  private humanize(value: string): string { return value.replaceAll(/([a-z])([A-Z])/g, '$1 $2').replaceAll(/[_-]+/g, ' ').replace(/^\w/, letter => letter.toUpperCase()); }
  private displayValue(value: unknown): string { return value === null || value === undefined ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value); }

  private showNotice(message: string): void {
    this.notice.set(message);
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.set(''), 4500);
  }
}
