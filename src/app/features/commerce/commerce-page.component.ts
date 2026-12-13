import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

export type CommerceView = 'rfq-create' | 'rfq-list' | 'quotes' | 'cart' | 'checkout' | 'orders' | 'order-detail' | 'invoice' | 'disputes' | 'subscriptions' | 'usage' | 'split';

@Component({
  selector: 'app-commerce-page',
  imports: [RouterLink],
  templateUrl: './commerce-page.component.html',
  styleUrl: './commerce-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommercePageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly view = signal<CommerceView>('rfq-list');

  ngOnInit(): void {
    this.route.data.subscribe(data => this.view.set((data['view'] as CommerceView) ?? 'rfq-list'));
  }
}
