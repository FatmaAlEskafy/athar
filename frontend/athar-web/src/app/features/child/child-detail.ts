import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PublicReportDto } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-child-detail',
  imports: [RouterLink, DatePipe],
  templateUrl: './child-detail.html'
})
export class ChildDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly reports = inject(ReportService);

  protected readonly report = signal<PublicReportDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly photos = computed(() => {
    const item = this.report();
    return item ? this.reports.photoUrls(item) : [];
  });
  protected readonly activePhoto = signal(0);
  protected readonly copied = signal(false);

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
