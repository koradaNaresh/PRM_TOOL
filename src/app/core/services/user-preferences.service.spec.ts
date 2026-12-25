import { TestBed } from '@angular/core/testing';
import { UserPreferencesService } from './user-preferences.service';

describe('UserPreferencesService', () => {
  beforeEach(() => {
    localStorage.removeItem('prm-user-preferences');
    localStorage.removeItem('prm-user');
    TestBed.configureTestingModule({});
  });

  it('persists appearance presets and applies them to the document', () => {
    const preferences = TestBed.inject(UserPreferencesService);
    preferences.setTheme('midnight');
    preferences.setDirection('rtl');
    preferences.setAccent('enterprise-blue');
    preferences.setFont('segoe');
    preferences.setTextSize('large');
    preferences.setDensity('compact');
    preferences.setTemplate('crm');

    expect(document.documentElement.getAttribute('data-theme')).toBe('midnight');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(document.documentElement.getAttribute('data-accent')).toBe('enterprise-blue');
    expect(document.documentElement.getAttribute('data-font')).toBe('segoe');
    expect(document.documentElement.getAttribute('data-font-size')).toBe('large');

    const saved = JSON.parse(localStorage.getItem('prm-user-preferences') ?? '{}');
    expect(saved.theme).toBe('midnight');
    expect(saved.direction).toBe('rtl');
    expect(saved.accent).toBe('enterprise-blue');
    expect(saved.density).toBe('compact');
    expect(saved.template).toBe('crm');
    expect(saved.textSize).toBe('large');
  });

  it('restores the saved appearance presets on a new service instance', () => {
    const preferences = TestBed.inject(UserPreferencesService);
    preferences.setTheme('dark');
    preferences.setAccent('ai-violet');
    preferences.setFont('arial');
    preferences.setTextSize('small');
    preferences.setDensity('compact');
    preferences.setTemplate('marketplace');

    expect(document.documentElement.getAttribute('data-template')).toBe('marketplace');
    expect(document.documentElement.getAttribute('data-density')).toBe('compact');
    expect(document.documentElement.getAttribute('data-font')).toBe('arial');
    expect(document.documentElement.getAttribute('data-font-size')).toBe('small');
  });

  it("updates and persists the current user's display profile", () => {
    const preferences = TestBed.inject(UserPreferencesService);
    preferences.setProfile({ name: 'Taylor Kim', organization: 'Vertex Systems' });

    expect(preferences.profile().name).toBe('Taylor Kim');
    expect(JSON.parse(localStorage.getItem('prm-user') ?? '{}').organization).toBe('Vertex Systems');
  });
});
