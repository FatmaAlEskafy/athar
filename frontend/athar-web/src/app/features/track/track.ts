import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { STATUS_LABELS, TYPE_LABELS } from '../../core/constants';
import { ReportStatus, TrackedReport } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-track',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  templateUrl: './track.html'
})
export class Track {
  private readonly builder = new FormBuilder();
  private readonly reports = inject(ReportService);

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly typeLabels = TYPE_LABELS;
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<TrackedReport | null>(null);

  protected readonly form = this.builder.group({
    reportNumber: ['', [Validators.required]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9\s-]{7,20}$/)]]
  });

  protected badgeClass(status: ReportStatus): string {
    switch (status) {
      case 'Approved':
        return 'at-badge--approved';
      case 'Rejected':
        return 'at-badge--error';
      case 'Resolved':
      case 'Matched':
        return 'at-badge--found';
      default:
        return 'at-badge--review';
    }
  }

  protected statusMessage(status: ReportStatus): string {
    switch (status) {
      case 'Approved':
        return 'البلاغ معتمد، وظاهر في قائمة الأطفال المفقودين على الموقع.';
      case 'Rejected':
        return 'البلاغ مرفوض. سبب الرفض مكتوب تحت.';
      case 'Resolved':
        return 'الحالة اتقفلت بعد ما تم العثور على الطفل.';
      case 'Matched':
        return 'فيه تطابق محتمل مع حالة تانية، والجهة المختصة بتتحقق منه.';
      default:
        return 'البلاغ وصل للجهة المختصة ولسه تحت المراجعة. مش بيظهر للعامة قبل الاعتماد.';
    }
  }

  /**
   * The decision as a person reads it: what the authority decided, and what it means for them.
   * Pending has no decision yet, so the page shows a waiting line instead.
   */
  protected decisionOf(status: ReportStatus): { title: string; next: string; tone: 'approved' | 'rejected' } | null {
    switch (status) {
      case 'Approved':
        return {
          tone: 'approved',
          title: 'البلاغ معتمد.',
          next: 'البلاغ ظاهر الآن في قائمة الأطفال المفقودين على الموقع، وممكن حد يتعرف على الطفل من الصورة.',
        };
      case 'Rejected':
        return {
          tone: 'rejected',
          title: 'البلاغ مرفوض.',
          next: 'لو عندك بيانات ناقصة أو تصحيح، اتصل بالجهة المختصة أو اتصل بالشرطة على 122.',
        };
      case 'Matched':
        return {
          tone: 'approved',
          title: 'فيه تطابق مع حالة طفل معثور عليه.',
          next: 'الجهة المختصة بتتحقق من التطابق وبتتواصل معاك.',
        };
      case 'Resolved':
        return {
          tone: 'approved',
          title: 'تم العثور على الطفل.',
          next: 'الحالة اتقفلت. شكرًا لكل اللي ساعد.',
        };
      default:
        return null;
    }
  }

  protected submit(): void {
    this.error.set(null);
    this.result.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('اكتب رقم البلاغ ورقم الموبايل اللي استخدمته في البلاغ.');
      return;
    }

    const value = this.form.getRawValue();
    this.loading.set(true);

    this.reports.track(value.reportNumber ?? '', value.phone ?? '').subscribe({
      next: (report) => {
        this.result.set(report);
        this.loading.set(false);
      },
      error: (response) => {
        this.loading.set(false);
        this.error.set(
          response?.status === 429
            ? 'محاولات كثيرة في وقت قصير. استنى شوية وحاول تاني.'
            : (response?.error?.message ?? 'تعذر البحث عن البلاغ. حاول تاني.')
        );
      }
    });
  }
}
