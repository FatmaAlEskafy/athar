import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="at-hero">
      <div class="at-container at-hero__in">
        <nav class="at-crumb" aria-label="مسار التنقل">
          <a routerLink="/">الرئيسية</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">تواصل معنا</span>
        </nav>
        <h1>تواصل معنا</h1>
        <p>لأي استفسار عن المنصة أو عن طريقة تقديم البلاغ.</p>
        <span class="at-hero__mark" aria-hidden="true">أ</span>
      </div>
    </section>

    <section class="at-section">
      <div class="at-container">
        <div class="at-grid at-grid--2" style="align-items: start">
          <form class="at-card at-card--pad-lg" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <h3 style="margin-bottom: var(--space-4)">أرسل رسالة</h3>

            <div class="at-notice" style="margin-bottom: var(--space-6)">
              <span aria-hidden="true">•</span>
              <span>
                إرسال الرسائل من هذا النموذج غير مفعّل حاليًا. لأمر عاجل يخص طفلًا، اتصل بالشرطة
                على <a href="tel:122">122</a> أو قدّم بلاغًا من صفحة «أبلغ الآن».
              </span>
            </div>

            <label class="at-field">
              <span class="at-label">الاسم <span class="at-req" aria-hidden="true">*</span></span>
              <input class="at-input" type="text" formControlName="name" aria-required="true" />
            </label>

            <label class="at-field">
              <span class="at-label">البريد الإلكتروني <span class="at-req" aria-hidden="true">*</span></span>
              <input class="at-input at-input--ltr" type="email" formControlName="email" aria-required="true" />
            </label>

            <label class="at-field">
              <span class="at-label">الرسالة <span class="at-req" aria-hidden="true">*</span></span>
              <textarea class="at-input" formControlName="message" aria-required="true"></textarea>
            </label>

            @if (notice()) {
              <div class="at-notice at-notice--error" role="alert" style="margin-bottom: var(--space-4)">
                {{ notice() }}
              </div>
            }

            <button class="at-btn at-btn--primary at-btn--lg" type="submit">إرسال</button>
          </form>

          <aside class="at-stack">
            <div class="at-card">
              <h3>صفحات قد تفيدك</h3>
              <ul class="at-list-check">
                <li><a routerLink="/report">تقديم بلاغ عن طفل مفقود أو معثور عليه</a></li>
                <li><a routerLink="/missing">الاطلاع على بلاغات الأطفال المفقودين</a></li>
                <li><a routerLink="/how-we-work">معرفة خطوات المراجعة والمطابقة</a></li>
              </ul>
            </div>

            <div class="at-sos">
              <div>
                <h3 style="margin-bottom: var(--space-2)">في حالة الطوارئ</h3>
                <a class="at-sos__number" href="tel:122" aria-label="اتصل بالشرطة على الرقم 122">122</a>
                <p class="at-small" style="margin-top: var(--space-2)">
                  اتصل بالشرطة على 122 فورًا. أثر لا يغني عن تحرير محضر رسمي.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `
})
export class Contact {
  private readonly builder = new FormBuilder();

  protected readonly form = this.builder.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.minLength(10)]]
  });

  protected readonly notice = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notice.set('اكتب الاسم والبريد الإلكتروني والرسالة.');
      return;
    }

    this.notice.set('إرسال الرسائل غير مفعّل حاليًا، ولم تُرسل رسالتك.');
  }
}
