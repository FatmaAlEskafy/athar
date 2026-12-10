import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { GENDER_LABELS, STATUS_LABELS, TYPE_LABELS } from '../../core/constants';
import { MatchCandidate, ReportDto } from '../../core/models/report.models';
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
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly note = signal('');
  protected readonly busy = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly actionDone = signal<string | null>(null);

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
      },
      error: () => {
        this.error.set('البلاغ غير موجود.');
        this.loading.set(false);
      }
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
      },
      error: (failure: { error?: { message?: string } }) => {
        this.busy.set(false);
        this.actionError.set(failure?.error?.message ?? 'تعذر تنفيذ الإجراء.');
      }
    });
  }
}
