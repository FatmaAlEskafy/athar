import { Component, inject, signal } from '@angular/core';
import { catchError, forkJoin, map, of } from 'rxjs';
import { TrackedReport } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';
import { dateAr } from '../data';
import { DcMobileMyReports } from '../gen/mobile-my-reports/mobile-my-reports';
import { DcMyReports } from '../gen/my-reports/my-reports';

/** What the report form keeps on this device after a successful send. */
interface SavedReport {
  no: string;
  kind: 'missing' | 'found';
  phone?: string;
  name: string;
  gov: string;
  age: string;
  sent: string;
}

const STORAGE_KEY = 'athar-my-new-reports';

/**
 * «بلاغاتي»: the reports sent from this device. The live status of each one comes from
 * POST /api/reports/track (report number + the phone written on the report).
 */
@Component({
  selector: 'page-my-reports',
  imports: [DcMyReports, DcMobileMyReports],
  template: `
    @if (props(); as p) {
      <div class="rsp-desk"><dc-my-reports [props]="p" /></div>
      <div class="rsp-mob"><dc-mobile-my-reports [props]="p" /></div>
    } @else {
      <div style="min-height: 70vh"></div>
    }
  `
})
export class MyReportsPage {
  private readonly reports = inject(ReportService);
  protected readonly props = signal<{ reports: unknown[] } | null>(null);

  constructor() {
    const saved = this.readSaved();

    if (saved.length === 0) {
      this.props.set({ reports: [] });
      return;
    }

    forkJoin(
      saved.map((r) =>
        this.reports.track(r.no, r.phone ?? '').pipe(
          map((live) => toCard(r, live)),
          catchError(() => of(toCard(r, null)))
        )
      )
    ).subscribe((cards) => this.props.set({ reports: cards }));
  }

  private readSaved(): SavedReport[] {
    try {
      const list = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(list) ? list.filter((r) => r && r.no && r.phone) : [];
    } catch {
      return [];
    }
  }
}

/** One card in the design's shape; without a live answer it stays «قيد المراجعة». */
function toCard(saved: SavedReport, live: TrackedReport | null) {
  const kind = saved.kind;
  const card: Record<string, unknown> = {
    id: 'n' + saved.no,
    kind,
    no: saved.no,
    name: live?.childName || saved.name,
    gov: saved.gov,
    age: saved.age,
    sent: live ? dateAr(live.createdAt) : saved.sent,
    upd: live?.reviewedAt ? dateAr(live.reviewedAt) : live ? dateAr(live.createdAt) : saved.sent,
    status: 'review',
    path: ['review'],
    img: ''
  };

  if (live?.publicId) {
    card['href'] = `/missing/${live.publicId}`;
  }

  const note = live?.reviewNote ? ` ملاحظة الجهة المختصة: ${live.reviewNote}` : '';

  switch (live?.status) {
    case 'Approved':
      Object.assign(card, { status: 'approved', path: ['review', 'approved'] });
      break;
    case 'Matched':
      // A confirmed match: the missing child's report is linked to a found-child report.
      Object.assign(
        card,
        kind === 'missing'
          ? { status: 'found', path: ['review', 'approved', 'found'] }
          : {
              status: 'approved',
              path: ['review', 'approved'],
              noteText: 'ربطت الجهة المختصة هذا البلاغ ببلاغ طفل مفقود، وتتابع الحالة مع الأسرة.'
            }
      );
      break;
    case 'Resolved':
      Object.assign(card, {
        status: 'closed',
        path: kind === 'missing' ? ['review', 'approved', 'found', 'closed'] : ['review', 'approved', 'closed']
      });
      break;
    case 'Rejected':
      Object.assign(card, {
        status: 'closed',
        path: ['review'],
        statusText: 'مرفوض',
        noteText: 'لم تعتمد الجهة المختصة هذا البلاغ.' + note
      });
      break;
  }

  return card;
}
