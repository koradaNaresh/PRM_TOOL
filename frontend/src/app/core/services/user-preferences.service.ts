import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

export type ColorTheme = 'light' | 'dark' | 'midnight';
export type TextDirection = 'ltr' | 'rtl';
export type AccentPreset = 'trade-orange' | 'enterprise-blue' | 'ai-violet' | 'graphite';
export type FontPreset = 'inter' | 'segoe' | 'arial' | 'tahoma';
export type DensityPreset = 'comfortable' | 'compact';
export type TextSizePreset = 'small' | 'standard' | 'large';
export type TemplatePreset = 'crm' | 'marketplace' | 'minimal';
export type WorkspaceRole = 'ROLE_ADMIN' | 'ROLE_SUPPLIER' | 'ROLE_BUYER' | 'ROLE_ENGINEER';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  organization: string;
  role: WorkspaceRole;
  buyerSegment?: 'B2B' | 'B2C';
  roles?: WorkspaceRole[];
  permissions?: string[];
  partnerId?: string | null;
}

const DEFAULT_PROFILE: UserProfile = {
  id: 'usr-demo-01',
  name: 'Jordan Davis',
  email: 'jordan@acme-industries.com',
  organization: 'Acme Industries',
  role: 'ROLE_ADMIN'
};

@Injectable({ providedIn: 'root' })
export class UserPreferencesService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly storageKey = 'prm-user-preferences';

  readonly theme = signal<ColorTheme>('light');
  readonly direction = signal<TextDirection>('ltr');
  readonly accent = signal<AccentPreset>('enterprise-blue');
  readonly font = signal<FontPreset>('segoe');
  readonly textSize = signal<TextSizePreset>('standard');
  readonly density = signal<DensityPreset>('comfortable');
  readonly template = signal<TemplatePreset>('crm');
  readonly profile = signal<UserProfile>(DEFAULT_PROFILE);

  constructor() {
    if (!this.browser) return;
    this.restore();
  }

  setTheme(theme: ColorTheme): void {
    this.theme.set(theme);
    this.applyDocumentSettings();
    this.persist();
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'light' ? 'dark' : 'light');
  }

  setAccent(accent: AccentPreset): void {
    this.accent.set(accent);
    this.applyDocumentSettings();
    this.persist();
  }

  setFont(font: FontPreset): void {
    this.font.set(font);
    this.applyDocumentSettings();
    this.persist();
  }

  setTextSize(textSize: TextSizePreset): void {
    this.textSize.set(textSize);
    this.applyDocumentSettings();
    this.persist();
  }

  setDensity(density: DensityPreset): void {
    this.density.set(density);
    this.applyDocumentSettings();
    this.persist();
  }

  setTemplate(template: TemplatePreset): void {
    this.template.set(template);
    this.applyDocumentSettings();
    this.persist();
  }

  setDirection(direction: TextDirection): void {
    this.direction.set(direction);
    this.applyDocumentSettings();
    this.persist();
  }

  toggleDirection(): void {
    this.setDirection(this.direction() === 'rtl' ? 'ltr' : 'rtl');
  }

  setProfile(profile: Partial<UserProfile>): void {
    this.profile.update(current => ({ ...current, ...profile }));
    this.persistProfile();
  }

  refreshProfile(): void {
    if (!this.browser) return;
    const stored = this.readJson<Partial<UserProfile>>('prm-user');
    if (stored) this.profile.update(current => ({ ...current, ...stored }));
  }

  private restore(): void {
    const preferences = this.readJson<{ theme?: ColorTheme; direction?: TextDirection; accent?: AccentPreset; font?: FontPreset; textSize?: TextSizePreset; density?: DensityPreset; template?: TemplatePreset }>(this.storageKey);
    const storedProfile = this.readJson<Partial<UserProfile>>('prm-user');
    if (preferences?.theme === 'dark' || preferences?.theme === 'light' || preferences?.theme === 'midnight') this.theme.set(preferences.theme);
    if (preferences?.direction === 'rtl' || preferences?.direction === 'ltr') this.direction.set(preferences.direction);
    if (preferences?.accent) this.accent.set(preferences.accent);
    if (preferences?.font) this.font.set(preferences.font);
    if (preferences?.textSize === 'small' || preferences?.textSize === 'standard' || preferences?.textSize === 'large') this.textSize.set(preferences.textSize);
    if (preferences?.density) this.density.set(preferences.density);
    if (preferences?.template) this.template.set(preferences.template);
    if (storedProfile) this.profile.update(current => ({ ...current, ...storedProfile }));
    this.applyDocumentSettings();
  }

  private applyDocumentSettings(): void {
    if (!this.browser) return;
    const root = this.document.documentElement;
    root.setAttribute('data-theme', this.theme());
    root.setAttribute('data-accent', this.accent());
    root.setAttribute('data-font', this.font());
    root.setAttribute('data-font-size', this.textSize());
    root.setAttribute('data-density', this.density());
    root.setAttribute('data-template', this.template());
    root.setAttribute('dir', this.direction());
  }

  private persist(): void {
    if (!this.browser) return;
    this.document.defaultView?.localStorage.setItem(this.storageKey, JSON.stringify({
      theme: this.theme(),
      direction: this.direction(),
      accent: this.accent(),
      font: this.font(),
      textSize: this.textSize(),
      density: this.density(),
      template: this.template()
    }));
  }

  private persistProfile(): void {
    if (!this.browser) return;
    this.document.defaultView?.localStorage.setItem('prm-user', JSON.stringify(this.profile()));
  }

  private readJson<T>(key: string): T | null {
    try {
      const value = this.document.defaultView?.localStorage.getItem(key);
      return value ? JSON.parse(value) as T : null;
    } catch {
      return null;
    }
  }
}
