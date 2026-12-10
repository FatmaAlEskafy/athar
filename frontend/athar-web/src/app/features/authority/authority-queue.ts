import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { STATUS_LABELS, TYPE_LABELS } from '../../core/constants';
import { PagedResult, ReportDto, ReportStats, ReportStatus, ReportType } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-authority-queue',
  imports: [RouterLink, DatePipe, FormsModule],
  templateUrl: './authority-queue.html'
})
export class AuthorityQueue implements OnInit {
  private readonly reports = inject(ReportService);

  protected readonly stats = signal<ReportStats | null>(null);
  protected readonly result = signal<PagedResult<ReportDto> | null>(null);
  protected readonly status = signal<ReportStatus | ''>('Pending');
  protected readonly type = signal<ReportType | ''>('');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly typeLabels = TYPE_LABELS;

  ngOnInit(): void {
    this.loadStats();
    this.load();
  }

  protected loadStats(): void {
    this.reports.getStats().subscribe({
      next: (value) => this.stats.set(value),
      error: () => this.stats.set(null)
    });
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.reports
      .getQueue({
        search: this.search().trim() || undefined,
        status: this.status(),
        type: this.type(),
        page: this.page(),
        pageSize: 10
      })
      .subscribe({
        next: (response) => {
          this.result.set(response);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('تعذر تحميل البلاغات.');
          this.loading.set(false);
        }
      });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected onStatus(event: Event): void {
    this.status.set((event.target as HTMLSelectElement).value as ReportStatus | '');
  }

  protected onType(event: Event): void {
    this.type.set((event.target as HTMLSelectElement).value as ReportType | '');
  }

  protected apply(): void {
    this.page.set(1);
    this.load();
    this.loadStats();
  }

  protected go(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected badgeClass(status: ReportStatus): string {
    switch (status) {
      case 'Pending':
        return 'at-badge--review';
      case 'Approved':
        return 'at-badge--approved';
      case 'Resolved':
        return 'at-badge--found';
      case 'Rejected':
        return 'at-badge--error';
      default:
        return 'at-badge--closed';
    }
  }
}
