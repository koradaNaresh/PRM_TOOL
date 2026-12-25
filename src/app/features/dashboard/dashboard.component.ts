import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EChartsCoreOption } from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import * as echarts from 'echarts/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import { UserPreferencesService } from '../../core/services/user-preferences.service';
import { AuthSessionService } from '../../core/auth/auth-session.service';
import { UserRole } from '../../core/models/generic-response';

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

interface DashboardKpi {
  label: string;
  value: string;
  change: string;
  icon: string;
  tone: string;
  detail: string;
}

interface DashboardActivity {
  name: string;
  initials: string;
  action: string;
  item: string;
  amount: string;
  time: string;
  tone: string;
}

interface DashboardAction {
  label: string;
  detail: string;
  icon: string;
  tone: string;
  path: string;
}

interface DashboardStage {
  label: string;
  value: number;
  tone: string;
}

interface DashboardOverview {
  workspaceLabel: string;
  description: string;
  actionLabel: string;
  actionPath: string;
  kpis: DashboardKpi[];
  trendTitle: string;
  trendDescription: string;
  trendTotal: string;
  trendChange: string;
  trendCaption: string;
  chartCategories: string[];
  chartValues: number[];
  pipelineTitle: string;
  pipelineDescription: string;
  pipelineTotal: string;
  pipelineStages: DashboardStage[];
  insightsTitle: string;
  insightsDescription: string;
  insightsPath: string;
  insightsLinkLabel: string;
  activity: DashboardActivity[];
  quickActions: DashboardAction[];
  calloutTitle: string;
  calloutDescription: string;
  calloutPath: string;
  calloutAction: string;
  chartColor: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent {
  private readonly preferences = inject(UserPreferencesService);
  private readonly authSession = inject(AuthSessionService);
  protected readonly firstName = computed(() => this.preferences.profile().name.split(/\s+/)[0] || 'there');
  protected readonly overview = computed(() => {
    const profile = this.preferences.profile();
    const role = this.authSession.currentUser()?.role ?? profile.role;
    return role === 'ROLE_BUYER' && profile.buyerSegment === 'B2C'
      ? B2C_BUYER_OVERVIEW
      : DASHBOARD_OVERVIEWS[role];
  });
  protected readonly chartOption = computed<EChartsCoreOption>(() => {
    const fontScale = { small: 0.9, standard: 1, large: 1.12 }[this.preferences.textSize()];
    const overview = this.overview();
    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 4, right: 6, top: 8, bottom: 28, containLabel: false },
      xAxis: { type: 'category', data: overview.chartCategories, axisLine: { lineStyle: { color: '#e9ecf0' } }, axisTick: { show: false }, axisLabel: { color: '#747686', fontSize: Math.round(11 * fontScale) } },
      yAxis: { type: 'value', min: 0, max: 30, splitNumber: 3, axisLabel: { color: '#747686', fontSize: Math.round(10 * fontScale) }, splitLine: { lineStyle: { color: '#e6eeff' } } },
      series: [{ type: 'bar', data: overview.chartValues, barMaxWidth: 18, itemStyle: { color: overview.chartColor, borderRadius: [4, 4, 0, 0] } }]
    };
  });
}

const DASHBOARD_OVERVIEWS: Record<UserRole, DashboardOverview> = {
  ROLE_ADMIN: {
    workspaceLabel: 'PLATFORM ADMINISTRATION',
    description: 'Monitor marketplace health, users, suppliers, and platform operations.',
    actionLabel: 'Open admin console',
    actionPath: '/admin',
    kpis: [
      { label: 'Active users', value: '1,284', change: '+8.2%', icon: '♙', tone: 'blue', detail: 'across all workspaces' },
      { label: 'Verified suppliers', value: '62', change: '+7', icon: '▣', tone: 'orange', detail: 'active marketplace sellers' },
      { label: 'Open disputes', value: '9', change: '3 urgent', icon: '⚑', tone: 'purple', detail: 'awaiting resolution' },
      { label: 'Marketplace GMV', value: '$84k', change: '+9.4%', icon: '$', tone: 'green', detail: 'month to date' }
    ],
    trendTitle: 'Marketplace activity',
    trendDescription: 'Transaction volume across the platform',
    trendTotal: '62',
    trendChange: '↗ 7 open',
    trendCaption: 'active suppliers',
    chartCategories: ['New', 'Review', 'Active', 'Paused', 'Closed'],
    chartValues: [18, 16, 12, 8, 8],
    pipelineTitle: 'Supplier onboarding',
    pipelineDescription: 'Verification and marketplace readiness',
    pipelineTotal: '62',
    pipelineStages: [{ label: 'Submitted', value: 18, tone: 'orange' }, { label: 'Review', value: 16, tone: 'blue' }, { label: 'Verified', value: 12, tone: 'green' }, { label: 'Needs attention', value: 8, tone: 'purple' }],
    insightsTitle: 'Platform activity',
    insightsDescription: 'Recent marketplace operations',
    insightsPath: '/admin/moderation',
    insightsLinkLabel: 'Review moderation',
    activity: [
      { name: 'Supplier verification', initials: 'SV', action: 'new application from', item: 'Meridian Controls', amount: 'Review', time: '12 min ago', tone: 'orange' },
      { name: 'Dispute escalation', initials: 'DE', action: 'requires review for', item: 'Order PRM-8821', amount: 'Urgent', time: '28 min ago', tone: 'purple' },
      { name: 'Marketplace listing', initials: 'ML', action: 'was flagged for', item: 'missing compliance data', amount: 'Moderate', time: '1 hr ago', tone: 'blue' },
      { name: 'Workspace activity', initials: 'WA', action: 'new organizations today', item: '12 registered', amount: '+12', time: 'Today', tone: 'green' }
    ],
    quickActions: [
      { label: 'Review moderation', detail: 'Resolve flagged listings', icon: '◈', tone: 'orange', path: '/admin/moderation' },
      { label: 'Manage users', detail: 'Review workspace access', icon: '♙', tone: 'blue', path: '/admin/users' },
      { label: 'Resolve disputes', detail: 'Follow up on open cases', icon: '⚑', tone: 'purple', path: '/admin/disputes' },
      { label: 'View analytics', detail: 'Explore platform performance', icon: '▥', tone: 'green', path: '/analytics' }
    ],
    calloutTitle: 'Platform health is looking good',
    calloutDescription: 'Review moderation and dispute queues to keep the marketplace running smoothly.',
    calloutPath: '/admin',
    calloutAction: 'Open admin console',
    chartColor: '#0037b0'
  },
  ROLE_SUPPLIER: {
    workspaceLabel: 'SELLER CONSOLE',
    description: 'Manage your listings, inventory, fulfillment, and marketplace performance.',
    actionLabel: 'Manage listings',
    actionPath: '/seller/listings',
    kpis: [
      { label: 'Active listings', value: '248', change: '+18', icon: '▦', tone: 'blue', detail: 'published in marketplace' },
      { label: 'Orders to fulfill', value: '16', change: '5 due today', icon: '▤', tone: 'orange', detail: 'ready for processing' },
      { label: 'Low stock items', value: '9', change: 'Needs action', icon: '◷', tone: 'purple', detail: 'replenish inventory' },
      { label: 'Pending payout', value: '$12.8k', change: '+6.4%', icon: '$', tone: 'green', detail: 'next settlement' }
    ],
    trendTitle: 'Fulfillment pipeline',
    trendDescription: 'Orders moving through delivery',
    trendTotal: '16',
    trendChange: '↗ 5 due',
    trendCaption: 'open orders',
    chartCategories: ['New', 'Accepted', 'Picking', 'Shipped', 'Delivered'],
    chartValues: [18, 16, 12, 8, 8],
    pipelineTitle: 'Orders to fulfill',
    pipelineDescription: 'Track progress from order to delivery',
    pipelineTotal: '16',
    pipelineStages: [{ label: 'New orders', value: 8, tone: 'orange' }, { label: 'Processing', value: 4, tone: 'blue' }, { label: 'Ready to ship', value: 3, tone: 'purple' }, { label: 'Shipped', value: 1, tone: 'green' }],
    insightsTitle: 'Seller activity',
    insightsDescription: 'Recent listing and fulfillment updates',
    insightsPath: '/seller/orders',
    insightsLinkLabel: 'Open fulfillment',
    activity: [
      { name: 'Order PRM-8821', initials: 'OR', action: 'needs fulfillment for', item: 'Precision gear set', amount: 'Due today', time: '12 min ago', tone: 'orange' },
      { name: 'Inventory alert', initials: 'IA', action: 'stock is running low for', item: 'Bearing 6205', amount: '8 left', time: '28 min ago', tone: 'purple' },
      { name: 'New quote request', initials: 'QR', action: 'received from', item: 'Apex Manufacturing', amount: 'Review', time: '1 hr ago', tone: 'blue' },
      { name: 'Payout settled', initials: 'PS', action: 'is ready for', item: 'January settlement', amount: '$4,280', time: 'Today', tone: 'green' }
    ],
    quickActions: [
      { label: 'Manage listings', detail: 'Update your product catalog', icon: '▣', tone: 'orange', path: '/seller/listings' },
      { label: 'Check inventory', detail: 'Review available stock', icon: '▦', tone: 'blue', path: '/seller/inventory' },
      { label: 'Fulfill orders', detail: 'Process open order requests', icon: '▤', tone: 'purple', path: '/seller/orders' },
      { label: 'Track shipments', detail: 'Update delivery progress', icon: '⇢', tone: 'green', path: '/seller/shipping' }
    ],
    calloutTitle: '5 orders are due to ship today',
    calloutDescription: 'Review fulfillment details and update shipment tracking for buyers.',
    calloutPath: '/seller/orders',
    calloutAction: 'Review orders',
    chartColor: '#ff6a00'
  },
  ROLE_BUYER: {
    workspaceLabel: 'B2B BUYER WORKSPACE',
    description: 'Find components, compare supplier quotes, and track your procurement.',
    actionLabel: 'Create RFQ',
    actionPath: '/rfq/create',
    kpis: [
      { label: 'Open RFQs', value: '12', change: '+3', icon: '◉', tone: 'blue', detail: 'awaiting supplier quotes' },
      { label: 'Orders in progress', value: '8', change: '2 arriving', icon: '▤', tone: 'orange', detail: 'across your suppliers' },
      { label: 'Saved parts', value: '34', change: '+6', icon: '▦', tone: 'purple', detail: 'in your sourcing lists' },
      { label: 'Spend this month', value: '$28.4k', change: '+4.1%', icon: '$', tone: 'green', detail: 'across active orders' }
    ],
    trendTitle: 'Sourcing activity',
    trendDescription: 'Requests moving through procurement',
    trendTotal: '12',
    trendChange: '↗ 3 new',
    trendCaption: 'open requests',
    chartCategories: ['Draft', 'Sent', 'Quoting', 'Awarded', 'Ordered'],
    chartValues: [18, 16, 12, 8, 8],
    pipelineTitle: 'Procurement pipeline',
    pipelineDescription: 'From quote request to purchase order',
    pipelineTotal: '28',
    pipelineStages: [{ label: 'Draft RFQs', value: 8, tone: 'orange' }, { label: 'Awaiting quotes', value: 12, tone: 'blue' }, { label: 'Ready to award', value: 4, tone: 'purple' }, { label: 'Orders placed', value: 4, tone: 'green' }],
    insightsTitle: 'Sourcing updates',
    insightsDescription: 'Recent quotes and order activity',
    insightsPath: '/rfq',
    insightsLinkLabel: 'Review RFQs',
    activity: [
      { name: 'RFQ-2026-184', initials: 'RF', action: 'received a new quote from', item: 'Northstar Robotics', amount: '$2,840', time: '12 min ago', tone: 'blue' },
      { name: 'Order PRM-8821', initials: 'OR', action: 'shipment update for', item: 'Precision gear set', amount: 'In transit', time: '28 min ago', tone: 'green' },
      { name: 'Saved component', initials: 'SC', action: 'price changed for', item: 'Bearing 6205', amount: '−4.2%', time: '1 hr ago', tone: 'orange' },
      { name: 'Invoice INV-4102', initials: 'IN', action: 'is ready to review from', item: 'Meridian Controls', amount: '$1,280', time: 'Today', tone: 'purple' }
    ],
    quickActions: [
      { label: 'Find a part', detail: 'Search marketplace components', icon: '⌕', tone: 'orange', path: '/storefront/search' },
      { label: 'Request a quote', detail: 'Invite suppliers to respond', icon: '◉', tone: 'blue', path: '/rfq/create' },
      { label: 'Review orders', detail: 'Track your open purchases', icon: '▤', tone: 'purple', path: '/orders' },
      { label: 'Open cart', detail: 'Review selected components', icon: '▧', tone: 'green', path: '/cart' }
    ],
    calloutTitle: '3 supplier quotes are ready to compare',
    calloutDescription: 'Review lead times, pricing, and supplier terms before awarding your request.',
    calloutPath: '/rfq/quotes',
    calloutAction: 'Compare quotes',
    chartColor: '#2673e8'
  },
  ROLE_ENGINEER: {
    workspaceLabel: 'ENGINEERING WORKSPACE',
    description: 'Explore compatible parts, manage BOMs, and review design-fit insights.',
    actionLabel: 'Explore BOMs',
    actionPath: '/storefront/bom',
    kpis: [
      { label: 'Active BOMs', value: '18', change: '+2', icon: '▦', tone: 'blue', detail: 'designs in progress' },
      { label: 'Parts to review', value: '24', change: '6 new', icon: '◷', tone: 'orange', detail: 'awaiting engineering review' },
      { label: 'Fit matches', value: '9', change: 'AI matched', icon: '⇄', tone: 'purple', detail: 'ready for validation' },
      { label: 'Open RFQs', value: '4', change: '+1', icon: '◉', tone: 'green', detail: 'linked to active designs' }
    ],
    trendTitle: 'Design collaboration',
    trendDescription: 'Components progressing through review',
    trendTotal: '18',
    trendChange: '↗ 2 active',
    trendCaption: 'active BOMs',
    chartCategories: ['Explore', 'Matched', 'Review', 'Approved', 'Released'],
    chartValues: [18, 16, 12, 8, 8],
    pipelineTitle: 'Parts review',
    pipelineDescription: 'Design-fit work across your BOMs',
    pipelineTotal: '24',
    pipelineStages: [{ label: 'New matches', value: 8, tone: 'orange' }, { label: 'Constraint check', value: 7, tone: 'blue' }, { label: 'Engineering review', value: 5, tone: 'purple' }, { label: 'Approved', value: 4, tone: 'green' }],
    insightsTitle: 'Design insights',
    insightsDescription: 'Fit matches and engineering tasks',
    insightsPath: '/crm/assistant',
    insightsLinkLabel: 'Open PRM Copilot',
    activity: [
      { name: 'Rotor Assembly', initials: 'RA', action: 'AI identified a likely fit with', item: '3-Speed Gearbox · 88%', amount: 'Review', time: '12 min ago', tone: 'purple' },
      { name: 'Helical Gear 42T', initials: 'HG', action: 'constraint check is ready for', item: 'Planetary Gear Set', amount: '92%', time: '28 min ago', tone: 'blue' },
      { name: 'Bearing 6205', initials: 'BR', action: 'needs tolerance review for', item: 'Rotor Assembly', amount: '74%', time: '1 hr ago', tone: 'orange' },
      { name: 'BOM-1048', initials: 'BM', action: 'has a new supplier quote for', item: 'Drive assembly', amount: 'Compare', time: 'Today', tone: 'green' }
    ],
    quickActions: [
      { label: 'Explore a BOM', detail: 'Find parts for your design', icon: '▦', tone: 'orange', path: '/storefront/bom' },
      { label: 'Compare components', detail: 'Review fit and specifications', icon: '⇄', tone: 'blue', path: '/storefront/compare' },
      { label: 'Review fit matches', detail: 'Open engineering insights', icon: '✳', tone: 'purple', path: '/crm/assistant' },
      { label: 'Create a quote request', detail: 'Source parts for your design', icon: '◉', tone: 'green', path: '/rfq/create' }
    ],
    calloutTitle: 'PRM Copilot found 3 design-fit matches',
    calloutDescription: 'Review compatibility evidence and share the recommended parts with procurement.',
    calloutPath: '/crm/assistant',
    calloutAction: 'Review fit matches',
    chartColor: '#7942e9'
  }
};

const B2C_BUYER_OVERVIEW: DashboardOverview = {
  ...DASHBOARD_OVERVIEWS.ROLE_BUYER,
  workspaceLabel: 'B2C BUYER WORKSPACE',
  description: 'Discover components, compare products, and keep track of your purchases.',
  actionLabel: 'Discover parts',
  actionPath: '/storefront',
  kpis: [
    { label: 'Recent orders', value: '4', change: '1 arriving', icon: '▤', tone: 'blue', detail: 'personal purchases' },
    { label: 'Saved parts', value: '18', change: '+3', icon: '▦', tone: 'orange', detail: 'in your shortlist' },
    { label: 'Price alerts', value: '6', change: '2 updated', icon: '◷', tone: 'purple', detail: 'for saved components' },
    { label: 'Spend this month', value: '$1,284', change: '+2.8%', icon: '$', tone: 'green', detail: 'across recent orders' }
  ],
  trendTitle: 'Your marketplace activity',
  trendDescription: 'Recent purchases and saved products',
  trendTotal: '18',
  trendChange: '↗ 3 saved',
  trendCaption: 'saved components',
  pipelineTitle: 'Your purchases',
  pipelineDescription: 'Track orders from purchase to delivery',
  pipelineTotal: '4',
  pipelineStages: [{ label: 'Processing', value: 1, tone: 'orange' }, { label: 'Ready to ship', value: 1, tone: 'blue' }, { label: 'In transit', value: 1, tone: 'purple' }, { label: 'Delivered', value: 1, tone: 'green' }],
  insightsTitle: 'Marketplace updates',
  insightsDescription: 'Recent product and order updates',
  insightsPath: '/orders',
  insightsLinkLabel: 'View your orders',
  activity: [
    { name: 'Order PRM-8821', initials: 'OR', action: 'is on its way from', item: 'Northstar Robotics', amount: 'In transit', time: '12 min ago', tone: 'blue' },
    { name: 'Saved component', initials: 'SC', action: 'has a new price for', item: 'Bearing 6205', amount: '−4.2%', time: '28 min ago', tone: 'green' },
    { name: 'Recently viewed', initials: 'RV', action: 'you may also like', item: 'Compact Gear Set', amount: 'Explore', time: '1 hr ago', tone: 'orange' },
    { name: 'Delivery update', initials: 'DU', action: 'is scheduled for', item: 'Precision sensor kit', amount: 'Tomorrow', time: 'Today', tone: 'purple' }
  ],
  quickActions: [
    { label: 'Discover parts', detail: 'Browse marketplace components', icon: '⌕', tone: 'orange', path: '/storefront' },
    { label: 'Compare products', detail: 'Check specs and availability', icon: '⇄', tone: 'blue', path: '/storefront/compare' },
    { label: 'Review orders', detail: 'Track your recent purchases', icon: '▤', tone: 'purple', path: '/orders' },
    { label: 'Open cart', detail: 'Continue shopping', icon: '▧', tone: 'green', path: '/cart' }
  ],
  calloutTitle: 'Two of your saved parts have new price updates',
  calloutDescription: 'Compare availability and current pricing before you place your next order.',
  calloutPath: '/storefront/compare',
  calloutAction: 'Compare parts'
};
