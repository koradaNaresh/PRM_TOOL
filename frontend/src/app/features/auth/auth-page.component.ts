import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../core/auth/auth-session.service';
import { DemoAccount } from '../../core/auth/auth-provider';
import { AuthApi } from '../../core/api/auth.api';
import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-auth-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuthPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authSession = inject(AuthSessionService);
  private readonly authApi = inject(AuthApi);
  protected mode: 'login' | 'register' | 'forgot' = 'login';
  protected username = '';
  protected name = '';
  protected email = '';
  protected password = '';
  protected company = '';
  protected buyerSegment: 'B2B' | 'B2C' = 'B2B';
  protected readonly error = signal('');
  protected readonly submitted = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly demoAccounts = this.authSession.demoAccounts;
  protected readonly demoMode = this.demoAccounts.length > 0;
  protected readonly apiMode = environment.useBackendApi;

  ngOnInit(): void {
    this.route.data.subscribe(data => this.mode = (data['mode'] as 'login' | 'register' | 'forgot') ?? 'login');
  }

  protected submit(): void {
    this.error.set('');
    if (this.mode === 'register' && this.apiMode) {
      this.submitRegistration();
      return;
    }
    if (this.mode === 'forgot' || this.mode === 'register') {
      if (!this.email.trim()) { this.error.set('Enter your email address to continue.'); return; }
      this.submitted.set(true);
      return;
    }
    if (!this.username.trim() || !this.password) { this.error.set('Enter your email and password to continue.'); return; }

    this.isSubmitting.set(true);
    this.authSession.login({ username: this.username, password: this.password }).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destination = returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/dashboard';
        void this.router.navigateByUrl(destination);
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.error.set(this.errorMessage(error, 'Sign-in failed. Check your email and password.'));
      }
    });
  }

  private submitRegistration(): void {
    this.error.set('');
    if (!this.name.trim() || !this.email.trim() || !this.company.trim() || this.password.length < 12) {
      this.error.set('Enter your name, email, organization, and a password of at least 12 characters.');
      return;
    }

    this.isSubmitting.set(true);
    this.authApi.register({
      name: this.name.trim(),
      email: this.email.trim(),
      password: this.password,
      organization: this.company.trim(),
      buyerSegment: this.buyerSegment
    }).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.submitted.set(true);
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.error.set(this.errorMessage(error, 'Registration failed.'));
      }
    });
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      if (Array.isArray(message)) return message.join(', ');
      if (typeof message === 'string') return message;
    }
    return error instanceof Error ? error.message : fallback;
  }

  protected selectDemoAccount(account: DemoAccount): void {
    this.username = account.username;
    this.password = account.password;
    this.error.set('');
  }
}
