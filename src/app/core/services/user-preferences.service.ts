import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

export type ColorTheme = 'light' | 'dark';
export type TextDirection = 'ltr' | 'rtl';
export type WorkspaceRole = 'ROLE_ADMIN' | 'ROLE_SUPPLIER' | 'ROLE_BUYER' | 'ROLE_ENGINEER';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  organization: string;
  role: WorkspaceRole;
  buyerSegment?: 'B2B' | 'B2C';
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
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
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
    const preferences = this.readJson<{ theme?: ColorTheme; direction?: TextDirection }>(this.storageKey);
    const storedProfile = this.readJson<Partial<UserProfile>>('prm-user');
    if (preferences?.theme === 'dark' || preferences?.theme === 'light') this.theme.set(preferences.theme);
    if (preferences?.direction === 'rtl' || preferences?.direction === 'ltr') this.direction.set(preferences.direction);
    if (storedProfile) this.profile.update(current => ({ ...current, ...storedProfile }));
    this.applyDocumentSettings();
  }

  private applyDocumentSettings(): void {
    if (!this.browser) return;
    this.document.documentElement.setAttribute('data-theme', this.theme());
    this.document.documentElement.setAttribute('dir', this.direction());
  }

  private persist(): void {
    if (!this.browser) return;
    this.document.defaultView?.localStorage.setItem(this.storageKey, JSON.stringify({ theme: this.theme(), direction: this.direction() }));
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
