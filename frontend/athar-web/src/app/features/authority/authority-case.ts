import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { GENDER_LABELS, STATUS_LABELS, TYPE_LABELS } from '../../core/constants';
import { Lead, MatchCandidate, ReportDto, ReportEvent, ReportEventType } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-authority-case',
  imports: [RouterLink, DatePipe],
  templateUrl: './authority-case.html'
})
export class AuthorityCase implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly reports = inject(ReportService);

  protected readonly id = Number(this.route.snapshot.paramMap.get('id'));
  protected readonly report = signal<ReportDto | null>(null);
  protected readonly matches = signal<MatchCandidate[]>([]);
  protected readonly events = signal<ReportEvent[]>([]);
  protected readonly leads = signal<Lead[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly note = signal('');
  protected readonly busy = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly actionDone = signal<string | null>(null);

  /** Approve and reject are the decision on a report that is still in the queue. */
  protected readonly canReview = computed(() => this.report()?.status === 'Pending');

  /** Closing a case only makes sense once it is approved and published. */
  protected readonly canResolve = computed(() => {
    const status = this.report()?.status;
    return status === 'Approved' || status === 'Matched';
  });

  protected readonly canReopen = computed(() => {
    const status = this.report()?.status;
    return !!status && status !== 'Pending';
  });

  protected readonly eventLabels: Record<ReportEventType, string> = {
    Created: 'أُنشئ البلاغ',
    Approved: 'اعتماد',
    Rejected: 'رفض',
    Resolved: 'إغلاق الحالة',
    Reopened: 'إعادة فتح',
    Matched: 'تأكيد مطابقة'
  };

  protected readonly genderLabels = GENDER_LABELS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly typeLabels = TYPE_LABELS;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.reports.getReport(this.id).subscribe({
      next: (response) => {
        this.report.set(response);
        this.loading.set(false);
        this.loadMatches();
        this.loadEvents();
        this.loadLeads();
      },
      error: () => {
        this.error.set('البلاغ غير موجود.');
        this.loading.set(false);
      }
    });
  }

  protected loadEvents(): void {
    this.reports.getEvents(this.id).subscribe({
      next: (events) => this.events.set(events),
      error: () => this.events.set([])
    });
  }

  protected eventBadge(type: ReportEventType): string {
    switch (type) {
      case 'Approved':
        return 'at-badge--approved';
      case 'Rejected':
        return 'at-badge--error';
      case 'Resolved':
      case 'Matched':
        return 'at-badge--found';
      default:
        return 'at-badge--closed';
    }
  }

  protected loadLeads(): void {
    this.reports.getLeads(this.id).subscribe({
      next: (leads) => this.leads.set(leads),
      error: () => this.leads.set([])
    });
  }

  /** Leads that came in from the public side of this case and nobody has worked through yet. */
  protected readonly openLeads = computed(() => this.leads().filter((lead) => !lead.isHandled).length);

  protected toggleLead(lead: Lead): void {
    this.reports.setLeadHandled(this.id, lead.id, !lead.isHandled).subscribe({
      next: (updated) =>
        this.leads.update((all) => all.map((item) => (item.id === updated.id ? updated : item))),
      error: () => this.actionError.set('تعذر تحديث حالة المعلومة.')
    });
  }

  protected loadMatches(): void {
    this.reports.getMatches(this.id).subscribe({
      next: (candidates) => this.matches.set(candidates),
      error: () => this.matches.set([])
    });
  }

  protected approve(): void {
    this.run(this.reports.approve(this.id, this.note().trim() || null), 'تم اعتماد البلاغ.');
  }

  protected reject(): void {
    if (!this.note().trim()) {
      this.actionError.set('اكتب سبب الرفض.');
      return;
    }

    this.run(this.reports.reject(this.id, this.note().trim()), 'تم رفض البلاغ.');
  }

  protected resolve(): void {
    this.run(this.reports.resolve(this.id, this.note().trim() || null), 'تم إغلاق الحالة.');
  }

  protected confirmMatch(candidateId: number): void {
    this.run(
      this.reports.confirmMatch(this.id, candidateId, this.note().trim() || null),
      'تم تأكيد المطابقة. البلاغان بقوا «مطابقة مؤكدة» ومرتبطين ببعض.'
    );
  }

  protected reopen(): void {
    if (!this.note().trim()) {
      this.actionError.set('اكتب سبب إعادة فتح البلاغ.');
      return;
    }

    this.run(this.reports.reopen(this.id, this.note().trim()), 'تم إعادة فتح البلاغ، ورجع قيد المراجعة.');
  }

  /** One line that says what this status means and what the authority can do next. */
  protected actionHint(): string {
    switch (this.report()?.status) {
      case 'Approved':
        return 'البلاغ معتمد وظاهر في قائمة الأطفال المفقودين. لو تم العثور على الطفل، اقفل الحالة.';
      case 'Matched':
        return 'البلاغ متطابق ومؤكد مع بلاغ تاني، والاتنين مرتبطين ببعض. اقفل الحالة لما يتم العثور على الطفل.';
      case 'Rejected':
        return 'البلاغ مرفوض ومش ظاهر للعامة. تقدر تعيد فتحه لو اتضح إن الرفض غلط.';
      case 'Resolved':
        return 'الحالة مقفولة بعد العثور على الطفل. تقدر تعيد فتحها لو ظهرت معلومات جديدة.';
      default:
        return 'البلاغ قيد المراجعة. اعتمده لينشر للعامة، أو ارفضه بسبب واضح.';
    }
  }

  protected onNote(event: Event): void {
    this.note.set((event.target as HTMLTextAreaElement).value);
  }

  protected photo(): string | null {
    const current = this.report();
    return current ? this.reports.photoUrl(current) : null;
  }

  private run(request: Observable<ReportDto>, doneMessage: string): void {
    this.busy.set(true);
    this.actionError.set(null);
    this.actionDone.set(null);

    request.subscribe({
      next: (updated) => {
        this.report.set(updated);
        this.busy.set(false);
        this.actionDone.set(doneMessage);
        this.loadMatches();
        this.loadEvents();
      },
      error: (failure: { error?: { message?: string } }) => {
        this.busy.set(false);
        this.actionError.set(failure?.error?.message ?? 'تعذر تنفيذ الإجراء.');
      }
    });
  }
}
