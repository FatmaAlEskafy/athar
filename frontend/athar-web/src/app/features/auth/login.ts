import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="at-hero">
      <div class="at-container at-hero__in">
        <nav class="at-crumb" aria-label="مسار التنقل">
          <a routerLink="/">الرئيسية</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">تسجيل الدخول</span>
        </nav>
        <h1>تسجيل الدخول</h1>
        <p>للدخول إلى بلاغات الجهة المختصة أو إلى حسابك.</p>
        <span class="at-hero__mark" aria-hidden="true">أ</span>
      </div>
    </section>

    <section class="at-section">
      <div class="at-container">
        <div style="max-width: 520px; margin: 0 auto">
          <form class="at-card at-card--pad-lg" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <label class="at-field">
              <span class="at-label">البريد الإلكتروني <span class="at-req" aria-hidden="true">*</span></span>
              <input
                class="at-input at-input--ltr"
                type="email"
                formControlName="email"
                aria-required="true"
                autocomplete="username" />
            </label>

            <label class="at-field">
              <span class="at-label">كلمة المرور <span class="at-req" aria-hidden="true">*</span></span>
              <input
                class="at-input"
                type="password"
                formControlName="password"
                aria-required="true"
                autocomplete="current-password" />
            </label>

            @if (error()) {
              <div class="at-notice at-notice--error" role="alert" style="margin-bottom: var(--space-4)">
                {{ error() }}
              </div>
            }

            <button class="at-btn at-btn--navy at-btn--lg" type="submit" [disabled]="saving()">
              {{ saving() ? 'جارٍ الدخول…' : 'تسجيل الدخول' }}
            </button>
          </form>
        </div>
      </div>
    </section>
  `
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly builder = new FormBuilder();

  protected readonly form = this.builder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('اكتب البريد الإلكتروني وكلمة المرور.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    this.auth.login({
      email: this.form.value.email ?? '',
      password: this.form.value.password ?? ''
    }).subscribe({
      next: () => {
        this.saving.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        void this.router.navigateByUrl(returnUrl ?? (this.auth.isAuthority() ? '/authority' : '/'));
      },
      error: () => {
        this.saving.set(false);
        this.error.set('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      }
    });
  }
}
