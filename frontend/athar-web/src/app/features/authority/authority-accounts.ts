import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminUser, UserRole } from '../../core/models/auth.models';
import { AdminService } from '../../core/services/admin.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-authority-accounts',
  imports: [RouterLink, DatePipe, ReactiveFormsModule],
  templateUrl: './authority-accounts.html'
})
export class AuthorityAccountsPage implements OnInit {
  private readonly accounts = inject(AdminService);
  private readonly auth = inject(AuthService);
  private readonly builder = new FormBuilder();

  protected readonly users = signal<AdminUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly formDone = signal<string | null>(null);

  protected readonly roleLabels: Record<UserRole, string> = {
    Reporter: 'مُبلّغ',
    Authority: 'جهة مختصة',
    Admin: 'مدير'
  };

  protected readonly currentUserId = computed(() => this.auth.currentUser()?.id ?? 0);

  /** Staff accounts only: reporters sign themselves up and are not managed here. */
  protected readonly staff = computed(() => this.users().filter((user) => user.role !== 'Reporter'));

  protected readonly form = this.builder.group({
    fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)]],
    role: ['Authority' as UserRole, [Validators.required]]
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.accounts.getUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('تعذر تحميل الحسابات.');
        this.loading.set(false);
      }
    });
  }

  protected create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('راجع الاسم والبريد وكلمة المرور.');
      return;
    }

    const value = this.form.getRawValue();
    this.busy.set(true);
    this.formError.set(null);
    this.formDone.set(null);

    this.accounts
      .createAccount({
        fullName: (value.fullName ?? '').trim(),
        email: (value.email ?? '').trim(),
        password: value.password ?? '',
        role: (value.role ?? 'Authority') as UserRole
      })
      .subscribe({
        next: (created) => {
          this.busy.set(false);
          this.formDone.set(`تم إنشاء حساب ${created.fullName}.`);
          this.form.reset({ fullName: '', email: '', password: '', role: 'Authority' });
          this.load();
        },
        error: (failure: { error?: { message?: string } }) => {
          this.busy.set(false);
          this.formError.set(failure?.error?.message ?? 'تعذر إنشاء الحساب.');
        }
      });
  }

  protected toggle(user: AdminUser): void {
    this.busy.set(true);
    this.error.set(null);

    this.accounts.setActive(user.id, !user.isActive).subscribe({
      next: (updated) => {
        this.users.update((all) => all.map((item) => (item.id === updated.id ? updated : item)));
        this.busy.set(false);
      },
      error: (failure: { error?: { message?: string } }) => {
        this.busy.set(false);
        this.error.set(failure?.error?.message ?? 'تعذر تحديث الحساب.');
      }
    });
  }

  protected roleBadge(role: UserRole): string {
    return role === 'Admin' ? 'at-badge--found' : 'at-badge--review';
  }
}
