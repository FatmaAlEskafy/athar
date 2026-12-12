import { Component, effect, inject, input, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ReportService } from '../../core/services/report.service';
import { apiMessage } from '../api-errors';
import { toCase } from '../data';
import { DcChildDetail } from '../gen/child-detail/child-detail';
import { DcMobileChildDetail } from '../gen/mobile-child-detail/mobile-child-detail';

/** One approved missing-child report, by its public id from the URL (/missing/:id). */
@Component({
  selector: 'page-child-detail',
  imports: [DcChildDetail, DcMobileChildDetail],
  template: `
    @if (data(); as props) {
      <div class="rsp-desk"><dc-child-detail [props]="props" /></div>
      <div class="rsp-mob"><dc-mobile-child-detail [props]="props" /></div>
    } @else if (notFound()) {
      <section dir="rtl" style="min-height: 60vh; display: flex; align-items: center; justify-content: center; padding: 96px 24px; background: #faf8f5; font-family: 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif; text-align: center">
        <div style="max-width: 520px">
          <h1 style="margin: 0; font-size: 28px; line-height: 1.5; color: #0b1f3a">هذا البلاغ غير متاح</h1>
          <p style="margin: 12px 0 28px; font-size: 16px; line-height: 1.9; color: #5b6676">ربما أُغلق البلاغ أو لم يُعتمد بعد. يمكنك تصفح البلاغات المعتمدة من قائمة الأطفال المفقودين.</p>
          <a href="/missing" style="display: inline-flex; align-items: center; min-height: 48px; padding: 0 28px; border-radius: 9999px; background: #d4a359; color: #0b1f3a; font-weight: 600; text-decoration: none">الأطفال المفقودون</a>
        </div>
      </section>
    } @else {
      <div style="min-height: 70vh"></div>
    }
  `
})
export class ChildDetailPage {
  /** Bound from the route parameter :id. */
  readonly id = input.required<string>();

  private readonly reports = inject(ReportService);
  private readonly auth = inject(AuthService);
  protected readonly data = signal<Record<string, unknown> | null>(null);
  protected readonly notFound = signal(false);

  constructor() {
    effect(() => {
      const id = this.id();
      this.data.set(null);
      this.notFound.set(false);
      forkJoin({
        current: this.reports.getPublicReport(id),
        others: this.reports.getPublicReports({ page: 1, pageSize: 12 })
      }).subscribe({
        next: ({ current, others }) => {
          const related = others.items
            .filter((r) => r.publicId !== id && r.status !== 'Resolved')
            .slice(0, 3)
            .map((r, i) => toCase(r, i + 2));
          this.data.set({
            current: toCase(current, 1),
            related,
            sendLead: (lead: { name?: string; phone: string; note: string }) =>
              this.sendLead(current.publicId, lead)
          });
        },
        error: () => this.notFound.set(true)
      });
    });
  }

  /**
   * «لديك معلومة عن هذا البلاغ؟» goes to the authority as a lead; nothing is published.
   * The name is optional: someone who leaves it blank is signed in, or simply left it empty,
   * and the lead is stored without a name rather than under a made-up label.
   */
  private sendLead(publicId: string, lead: { name?: string; phone: string; note: string }): Promise<void> {
    const typed = (lead.name ?? '').trim();
    const name = typed || (this.auth.currentUser()?.fullName ?? '').trim();
    return firstValueFrom(this.reports.createLead(publicId, { name, phone: lead.phone, note: lead.note })).then(
      () => undefined,
      (err) => Promise.reject(apiMessage(err))
    );
  }
}
