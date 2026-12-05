import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserPreferencesService, WorkspaceRole } from '../../core/services/user-preferences.service';

@Component({
  selector: 'app-auth-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.scss'
})
export class AuthPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly preferences = inject(UserPreferencesService);
  protected mode: 'login' | 'register' | 'forgot' = 'login';
  protected email = 'jordan@acme-industries.com';
  protected password = '';
  protected company = '';
  protected readonly error = signal('');
  protected readonly submitted = signal(false);

  ngOnInit(): void {
    this.route.data.subscribe(data => this.mode = (data['mode'] as 'login' | 'register' | 'forgot') ?? 'login');
  }

  protected submit(): void {
    this.error.set('');
    if (!this.email.trim() || (this.mode !== 'forgot' && !this.password.trim())) {
      this.error.set('Enter your email and password to continue.');
      return;
    }
    if (this.mode === 'forgot') {
      this.submitted.set(true);
      return;
    }
    const role: WorkspaceRole = this.mode === 'register' ? 'ROLE_B2B_BUYER' : 'ROLE_ADMIN';
    const name = this.email.split('@')[0].split(/[._-]/).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
    const profile = { id: 'usr-demo-01', name, email: this.email, organization: this.company.trim() || 'Acme Industries', role };
    localStorage.setItem('prm-access-token', `mock.jwt.${btoa(JSON.stringify({ sub: profile.id, role, exp: Date.now() + 3600000 }))}`);
    localStorage.setItem('prm-user', JSON.stringify(profile));
    this.preferences.setProfile(profile);
    void this.router.navigateByUrl('/dashboard');
  }
}
