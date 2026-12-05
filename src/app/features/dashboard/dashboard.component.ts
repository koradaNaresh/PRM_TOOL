import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EChartsCoreOption } from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import * as echarts from 'echarts/core';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import { UserPreferencesService } from '../../core/services/user-preferences.service';

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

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
  protected readonly firstName = computed(() => this.preferences.profile().name.split(/\s+/)[0] || 'there');
  protected readonly kpis = [
    { label: 'Revenue MTD', value: '$284,590', change: '+12.8%', icon: '$', tone: 'orange', detail: 'vs. last month' },
    { label: 'Total orders', value: '1,284', change: '+8.2%', icon: '▤', tone: 'blue', detail: 'vs. last month' },
    { label: 'Ready to ship', value: '38', change: '12 urgent', icon: '↗', tone: 'purple', detail: 'across 8 suppliers' },
    { label: 'Active subscriptions', value: '64', change: '+4.6%', icon: '⟳', tone: 'green', detail: 'renewals this month' }
  ];
  protected readonly activity = [
    { name: 'Apex Manufacturing', initials: 'AM', action: 'placed an order', item: 'Industrial sensor assembly', amount: '$12,480', time: '2 min ago', tone: 'blue' },
    { name: 'Northstar Robotics', initials: 'NR', action: 'submitted a quote for', item: 'RFQ-2025-084', amount: '$8,240', time: '18 min ago', tone: 'purple' },
    { name: 'Vertex Components', initials: 'VC', action: 'confirmed shipment', item: 'Order #ORD-4821', amount: '$4,610', time: '42 min ago', tone: 'green' },
    { name: 'Meridian Controls', initials: 'MC', action: 'requested a quote for', item: 'Hydraulic valve kit', amount: '$2,950', time: '1 hr ago', tone: 'orange' }
  ];
  protected readonly bars = [40, 56, 49, 72, 60, 83, 68, 91, 73, 100, 79, 88];
  protected readonly chartOption: EChartsCoreOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 4, right: 6, top: 8, bottom: 23, containLabel: false },
    xAxis: { type: 'category', data: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], axisLine: { lineStyle: { color: '#e9ecf0' } }, axisTick: { show: false }, axisLabel: { color: '#9da6b2', fontSize: 9 } },
    yAxis: { type: 'value', min: 0, max: 300, splitNumber: 3, axisLabel: { color: '#9da6b2', fontSize: 8, formatter: (value: number) => `$${value}k` }, splitLine: { lineStyle: { color: '#f0f2f5' } } },
    series: [{ type: 'bar', data: [96, 142, 128, 180, 161, 214, 188, 240, 218, 284, 252, 284], barMaxWidth: 18, itemStyle: { color: '#ff8b43', borderRadius: [4, 4, 0, 0] } }]
  };
}
