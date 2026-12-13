import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../core/auth/auth-session.service';
import { DemoAccount } from '../../core/auth/auth-provider';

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
  protected mode: 'login' | 'register' | 'forgot' = 'login';
  protected username = '';
  protected email = '';
  protected password = '';
  protected company = '';
  protected readonly error = signal('');
  protected readonly submitted = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly demoAccounts = this.authSession.demoAccounts;
  protected readonly demoMode = this.demoAccounts.length > 0;

  ngOnInit(): void {
    this.route.data.subscribe(data => this.mode = (data['mode'] as 'login' | 'register' | 'forgot') ?? 'login');
  }

  protected submit(): void {
    this.error.set('');
    if (this.mode === 'forgot' || this.mode === 'register') {
      if (!this.email.trim()) { this.error.set('Enter your email address to continue.'); return; }
      this.submitted.set(true);
      return;
    }
    if (!this.username.trim() || !this.password) { this.error.set('Enter the username and password for a demo role.'); return; }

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
        this.error.set(error instanceof Error ? error.message : 'Sign-in failed. Check the demo credentials and try again.');
      }
    });
  }

  protected selectDemoAccount(account: DemoAccount): void {
    this.username = account.username;
    this.password = account.password;
    this.error.set('');
  }
}
