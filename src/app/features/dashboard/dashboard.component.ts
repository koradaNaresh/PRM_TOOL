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
    { label: 'Parts', value: '248', change: '+18', icon: '▦', tone: 'blue', detail: 'active catalog records' },
    { label: 'Open relationships', value: '62', change: '+7', icon: '⇄', tone: 'orange', detail: 'across assemblies' },
    { label: 'Ready to ship', value: '9', change: 'AI matched', icon: '↗', tone: 'purple', detail: 'fit + stock + policy' },
    { label: 'Revenue MTD', value: '$84k', change: '+9.4%', icon: '$', tone: 'green', detail: 'vs. last month' }
  ];
  protected readonly activity = [
    { name: 'Rotor Assembly', initials: 'RA', action: 'AI identified a likely link to', item: '3-Speed Gearbox · 88%', amount: 'Fit', time: 'Needs review', tone: 'purple' },
    { name: 'Helical Gear 42T', initials: 'HG', action: 'constraint check is ready for', item: 'Planetary Gear Set', amount: '92%', time: 'Ready', tone: 'blue' },
    { name: 'Bearing 6205', initials: 'BR', action: 'needs tolerance review for', item: 'Rotor Assembly', amount: '74%', time: 'Review', tone: 'orange' },
    { name: 'NDA policy', initials: 'NP', action: 'was attached to', item: '12 part listings', amount: 'Policy', time: 'Updated today', tone: 'green' }
  ];
  protected readonly bars = [40, 56, 49, 72, 60, 83, 68, 91, 73, 100, 79, 88];
  protected readonly chartOption: EChartsCoreOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 4, right: 6, top: 8, bottom: 23, containLabel: false },
    xAxis: { type: 'category', data: ['Prospect', 'Proposed', 'Check', 'Approved', 'Released'], axisLine: { lineStyle: { color: '#e9ecf0' } }, axisTick: { show: false }, axisLabel: { color: '#9da6b2', fontSize: 9 } },
    yAxis: { type: 'value', min: 0, max: 30, splitNumber: 3, axisLabel: { color: '#9da6b2', fontSize: 8 }, splitLine: { lineStyle: { color: '#f0f2f5' } } },
    series: [{ type: 'bar', data: [18, 16, 12, 8, 8], barMaxWidth: 18, itemStyle: { color: '#1677ff', borderRadius: [4, 4, 0, 0] } }]
  };
}
