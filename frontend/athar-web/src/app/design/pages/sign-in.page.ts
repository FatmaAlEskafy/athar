import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthResponse, RegisterRequest } from '../../core/models/auth.models';
import { AuthService } from '../../core/services/auth.service';
import { apiMessage } from '../api-errors';
import { DcMobileSignIn } from '../gen/mobile-sign-in/mobile-sign-in';
import { DcSignIn } from '../gen/sign-in/sign-in';

/** Sign in and create an account, through the auth API. */
@Component({
  selector: 'page-sign-in',
  imports: [DcSignIn, DcMobileSignIn],
  template: `
    <div class="rsp-desk"><dc-sign-in [props]="props" /></div>
    <div class="rsp-mob"><dc-mobile-sign-in [props]="props" /></div>
  `
})
export class SignInPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly props = {
    login: (body: { email: string; password: string }) =>
      this.finish(firstValueFrom(this.auth.login(body)), 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'),
    register: (body: RegisterRequest) =>
      this.finish(firstValueFrom(this.auth.register(body)), 'تعذّر إنشاء الحساب. حاول مرة أخرى.')
  };

  /** After signing in: back to where the user was sent from, or the authority queue. */
  private finish(call: Promise<AuthResponse>, fallback: string): Promise<void> {
    return call.then(
      (res) => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (returnUrl) {
          void this.router.navigateByUrl(returnUrl);
        } else if (res.user.role === 'Authority' || res.user.role === 'Admin') {
          void this.router.navigateByUrl('/authority');
        }
      },
      (err) => Promise.reject(apiMessage(err) || fallback)
    );
  }
}
