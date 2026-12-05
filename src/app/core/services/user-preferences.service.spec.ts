import { TestBed } from '@angular/core/testing';
import { UserPreferencesService } from './user-preferences.service';

describe('UserPreferencesService', () => {
  beforeEach(() => {
    localStorage.removeItem('prm-user-preferences');
    localStorage.removeItem('prm-user');
    TestBed.configureTestingModule({});
  });

  it('persists theme and text direction and applies them to the document', () => {
    const preferences = TestBed.inject(UserPreferencesService);
    preferences.setTheme('dark');
    preferences.setDirection('rtl');

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(JSON.parse(localStorage.getItem('prm-user-preferences') ?? '{}')).toEqual({ theme: 'dark', direction: 'rtl' });
  });

  it("updates and persists the current user's display profile", () => {
    const preferences = TestBed.inject(UserPreferencesService);
    preferences.setProfile({ name: 'Taylor Kim', organization: 'Vertex Systems' });

    expect(preferences.profile().name).toBe('Taylor Kim');
    expect(JSON.parse(localStorage.getItem('prm-user') ?? '{}').organization).toBe('Vertex Systems');
  });
});
