import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

export type MarketplaceView = 'home' | 'search' | 'detail' | 'supplier' | 'bom' | 'compare';

@Component({
  selector: 'app-marketplace-page',
  imports: [RouterLink],
  templateUrl: './marketplace-page.component.html',
  styleUrl: './marketplace-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MarketplacePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly view = signal<MarketplaceView>('home');
  protected readonly products = [
    { id: 'GBX-2101', name: 'Helical Gear 42T', price: '$42.00', tier: '$33.00 at 500+', supplier: 'Helix Gearworks', policy: 'NDA', fit: '92%', ready: true },
    { id: 'GBX-2100', name: 'Planetary Gear Set', price: '$310.00', tier: 'MOQ 10', supplier: 'Northgrid Charging', policy: 'NDA', fit: '88%', ready: true },
    { id: 'CHG-3101', name: 'CCS2 Connector', price: '$89.90', tier: 'MOQ 10', supplier: 'Volt Drive Motors', policy: 'Open', fit: '81%', ready: true },
    { id: 'PWR-4401', name: 'DC Power Module', price: '$1,450.00', tier: 'MOQ 10', supplier: 'Helix Gearworks', policy: 'NDA', fit: '90%', ready: true }
  ];
  protected readonly categories = ['Gears', 'Gearboxes', 'Motors', 'EV charging', 'Connectors', 'Bearings', 'Assemblies'];

  ngOnInit(): void {
    this.route.data.subscribe(data => this.view.set((data['view'] as MarketplaceView) ?? 'home'));
  }
}
