import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MarketplaceApi } from '../../core/api/marketplace.api';
import { PartRecord, PartsApi } from '../../core/api/parts.api';
import { environment } from '../../../environments/environment';

export type MarketplaceView = 'home' | 'search' | 'detail' | 'supplier' | 'bom' | 'compare';

interface ProductCard {
  id: string;
  name: string;
  status: string;
  price: string;
  tier: string;
  supplier: string;
  policy: string;
  fit: string;
  ready: boolean;
}

interface SupplierRecord extends Record<string, unknown> {
  id: string;
  name: string;
  status: string;
  location?: string;
  amount?: number;
}

const DEMO_PRODUCTS: ProductCard[] = [
  { id: 'GBX-2101', name: 'Helical Gear 42T', status: 'Active', price: '$42.00', tier: '$33.00 at 500+', supplier: 'Helix Gearworks', policy: 'NDA', fit: '92%', ready: true },
  { id: 'GBX-2100', name: 'Planetary Gear Set', status: 'Active', price: '$310.00', tier: 'MOQ 10', supplier: 'Northgrid Charging', policy: 'NDA', fit: '88%', ready: true },
  { id: 'CHG-3101', name: 'CCS2 Connector', status: 'Active', price: '$89.90', tier: 'MOQ 10', supplier: 'Volt Drive Motors', policy: 'Open', fit: '81%', ready: true },
  { id: 'PWR-4401', name: 'DC Power Module', status: 'Active', price: '$1,450.00', tier: 'MOQ 10', supplier: 'Helix Gearworks', policy: 'NDA', fit: '90%', ready: true }
];

@Component({
  selector: 'app-marketplace-page',
  imports: [RouterLink],
  templateUrl: './marketplace-page.component.html',
  styleUrl: './marketplace-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarketplacePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly partsApi = inject(PartsApi);
  private readonly marketplaceApi = inject(MarketplaceApi);
  protected readonly view = signal<MarketplaceView>('home');
  protected readonly products = signal<ProductCard[]>(DEMO_PRODUCTS);
  protected readonly selectedProduct = signal<ProductCard | null>(null);
  protected readonly suppliers = signal<SupplierRecord[]>([]);
  protected readonly selectedSupplier = signal<SupplierRecord | null>(null);
  protected readonly error = signal('');
  protected readonly categories = ['Gears', 'Gearboxes', 'Motors', 'EV charging', 'Connectors', 'Bearings', 'Assemblies'];

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      const view = (data['view'] as MarketplaceView) ?? 'home';
      this.view.set(view);
      if (!environment.useBackendApi) return;
      if (view === 'home' || view === 'search' || view === 'detail') {
        this.loadParts();
      }
      if (view === 'home' || view === 'search' || view === 'supplier') {
        this.loadSuppliers();
      }
    });
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (this.view() === 'detail' && id) {
        this.selectedProduct.set(this.products().find(product => product.id === id) ?? null);
      }
      if (this.view() === 'supplier') {
        this.selectedSupplier.set(this.suppliers().find(supplier => supplier.id === id) ?? this.suppliers()[0] ?? null);
      }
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

  private loadParts(): void {
    this.partsApi.list().subscribe({
      next: response => {
        this.products.set(response.data.map(part => this.toProduct(part)));
        const id = this.route.snapshot.paramMap.get('id');
        this.selectedProduct.set(this.products().find(product => product.id === id) ?? this.products()[0] ?? null);
      },
      error: error => this.error.set(this.errorMessage(error))
    });
  }

  private loadSuppliers(): void {
    this.marketplaceApi.list<SupplierRecord>('suppliers').subscribe({
      next: response => {
        this.suppliers.set(response.data);
        const id = this.route.snapshot.paramMap.get('id');
        this.selectedSupplier.set(this.suppliers().find(supplier => supplier.id === id) ?? this.suppliers()[0] ?? null);
      },
      error: error => this.error.set(this.errorMessage(error))
    });
  }

  private toProduct(part: PartRecord): ProductCard {
    return {
      id: part.id,
      name: part.name,
      status: part.status,
      price: `$${Number(part.amount ?? 0).toFixed(2)}`,
      tier: 'Contact supplier for volume pricing',
      supplier: part.manufacturer || 'Marketplace supplier',
      policy: 'Open',
      fit: 'Not assessed',
      ready: part.status.toLowerCase() === 'active'
    };
  }
}
