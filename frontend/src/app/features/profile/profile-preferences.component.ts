import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  AccentPreset,
  ColorTheme,
  DensityPreset,
  FontPreset,
  TemplatePreset,
  TextSizePreset,
  TextDirection,
  UserPreferencesService
} from '../../core/services/user-preferences.service';

@Component({
  selector: 'app-profile-preferences',
  imports: [FormsModule, RouterLink],
  templateUrl: './profile-preferences.component.html',
  styleUrl: './profile-preferences.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfilePreferencesComponent {
  protected readonly preferences = inject(UserPreferencesService);
  protected readonly saved = signal(false);
  protected readonly profile = this.preferences.profile;
  protected readonly name = signal(this.profile().name);
  protected readonly organization = signal(this.profile().organization);

  protected readonly themes: { value: ColorTheme; label: string; swatch: string }[] = [
    { value: 'light', label: 'Light', swatch: '#f7f8fa' },
    { value: 'dark', label: 'Dark', swatch: '#17202d' },
    { value: 'midnight', label: 'Midnight', swatch: '#090d14' }
  ];

  protected readonly accents: { value: AccentPreset; label: string; color: string }[] = [
    { value: 'enterprise-blue', label: 'Enterprise blue', color: '#0037b0' },
    { value: 'trade-orange', label: 'Trade orange', color: '#ac3400' },
    { value: 'ai-violet', label: 'AI violet', color: '#5800c0' },
    { value: 'graphite', label: 'Graphite', color: '#233144' }
  ];

  protected readonly fonts: { value: FontPreset; label: string; sample: string }[] = [
    { value: 'inter', label: 'Inter', sample: 'Aa' },
    { value: 'segoe', label: 'Segoe UI', sample: 'Aa' },
    { value: 'arial', label: 'Arial', sample: 'Aa' },
    { value: 'tahoma', label: 'Tahoma', sample: 'Aa' }
  ];

  protected readonly textSizes: { value: TextSizePreset; label: string; description: string; sample: string }[] = [
    { value: 'small', label: 'Small', description: 'More information on screen', sample: 'Aa' },
    { value: 'standard', label: 'Standard', description: 'Balanced reading size', sample: 'Aa' },
    { value: 'large', label: 'Large', description: 'Larger, easier-to-read text', sample: 'Aa' }
  ];

  protected readonly densities: { value: DensityPreset; label: string; description: string }[] = [
    { value: 'comfortable', label: 'Comfortable', description: 'More breathing room' },
    { value: 'compact', label: 'Compact', description: 'More data per screen' }
  ];

  protected readonly templates: { value: TemplatePreset; label: string; description: string }[] = [
    { value: 'crm', label: 'CRM', description: 'Salesforce-style panels' },
    { value: 'marketplace', label: 'Marketplace', description: 'Trade-first dense layout' },
    { value: 'minimal', label: 'Minimal', description: 'Flat and distraction-free' }
  ];

  protected setTheme(theme: ColorTheme): void { this.preferences.setTheme(theme); }
  protected setAccent(accent: AccentPreset): void { this.preferences.setAccent(accent); }
  protected setFont(font: FontPreset): void { this.preferences.setFont(font); }
  protected setTextSize(textSize: TextSizePreset): void { this.preferences.setTextSize(textSize); }
  protected setDensity(density: DensityPreset): void { this.preferences.setDensity(density); }
  protected setTemplate(template: TemplatePreset): void { this.preferences.setTemplate(template); }
  protected setDirection(direction: TextDirection): void { this.preferences.setDirection(direction); }

  protected initials(): string {
    return this.profile().name.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase();
  }

  protected roleLabel(): string {
    const role = this.profile().role.replace('ROLE_', '').replaceAll('_', ' ').toLowerCase();
    return role.replace(/\b\w/g, letter => letter.toUpperCase());
  }

  protected saveProfile(): void {
    this.preferences.setProfile({
      name: this.name().trim() || this.profile().name,
      organization: this.organization().trim() || this.profile().organization
    });
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2200);
  }
}
