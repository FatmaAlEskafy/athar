import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PublicReportDto } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-child-detail',
  imports: [RouterLink, DatePipe, ReactiveFormsModule],
  templateUrl: './child-detail.html'
})
export class ChildDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly reports = inject(ReportService);
  private readonly builder = new FormBuilder();

  protected readonly report = signal<PublicReportDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly photos = computed(() => {
    const item = this.report();
    return item ? this.reports.photoUrls(item) : [];
  });
  protected readonly activePhoto = signal(0);
  protected readonly copied = signal(false);

  // The lead form: a family that has found a child points at this case.
  protected readonly leadSending = signal(false);
  protected readonly leadError = signal<string | null>(null);
  protected readonly leadSent = signal(false);
  protected readonly leadForm = this.builder.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9\s-]{7,20}$/)]],
    note: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]]
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.error.set('هذا البلاغ غير متاح.');
      this.loading.set(false);
      return;
    }

    this.reports.getPublicReport(id).subscribe({
      next: (response) => {
        this.report.set(response);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('هذا البلاغ غير متاح.');
        this.loading.set(false);
      }
    });
  }

  /** Sends the lead to the authority. Nothing is published anywhere; the case page does not change. */
  protected sendLead(): void {
    const item = this.report();

    if (!item) {
      return;
    }

    if (this.leadForm.invalid) {
      this.leadForm.markAllAsTouched();
      this.leadError.set('راجع الاسم ورقم الموبايل والتفاصيل.');
      return;
    }

    const value = this.leadForm.getRawValue();
    this.leadSending.set(true);
    this.leadError.set(null);

    this.reports
      .createLead(item.publicId, {
        name: (value.name ?? '').trim(),
        phone: (value.phone ?? '').trim(),
        note: (value.note ?? '').trim()
      })
      .subscribe({
        next: () => {
          this.leadSending.set(false);
          this.leadSent.set(true);
          this.leadForm.reset({ name: '', phone: '', note: '' });
        },
        error: (failure: { error?: { message?: string } }) => {
          this.leadSending.set(false);
          this.leadError.set(failure?.error?.message ?? 'تعذر إرسال المعلومة. حاول تاني.');
        }
      });
  }

  protected photo(): string | null {
    const all = this.photos();
    return all[this.activePhoto()] ?? null;
  }

  protected selectPhoto(index: number): void {
    this.activePhoto.set(index);
  }

  /** The absolute link to this case, which is also what the link preview shows. */
  protected shareUrl(): string {
    const item = this.report();
    return item
      ? `${window.location.origin}/missing/${item.publicId}`
      : window.location.href;
  }

  protected shareText(): string {
    const item = this.report();

    if (!item) {
      return '';
    }

    const age = item.age != null ? `، ${item.age} سنة` : '';

    return `طفل مفقود: ${item.childName}${age}، ${item.governorate}. لو عندك أي معلومة اتصل بالشرطة على 122.\n${this.shareUrl()}`;
  }

  protected whatsappHref(): string {
    return `https://wa.me/?text=${encodeURIComponent(this.shareText())}`;
  }

  protected facebookHref(): string {
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.shareUrl())}`;
  }

  protected canNativeShare(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  }

  protected async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.shareUrl());
      this.copied.set(true);
      window.setTimeout(() => this.copied.set(false), 2500);
    } catch {
      this.copied.set(false);
    }
  }

  protected async nativeShare(): Promise<void> {
    const item = this.report();

    if (!item || !this.canNativeShare()) {
      return;
    }

    try {
      await navigator.share({
        title: `طفل مفقود: ${item.childName}`,
        text: this.shareText(),
        url: this.shareUrl()
      });
    } catch {
      // The user closed the share sheet; nothing to do.
    }
  }
}
