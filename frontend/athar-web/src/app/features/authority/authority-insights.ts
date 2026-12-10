import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthorityInsights, GovernorateInsight, WeeklyInsight } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-authority-insights',
  imports: [RouterLink, DatePipe, DecimalPipe],
  templateUrl: './authority-insights.html'
})
export class AuthorityInsightsPage implements OnInit {
  private readonly reports = inject(ReportService);

  protected readonly data = signal<AuthorityInsights | null>(null);
  protected readonly loading = signal(true);
  protected readonly exporting = signal(false);
  protected readonly exportError = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  /** Tallest week, so the bars share one scale. */
  protected readonly weekPeak = computed(() => {
    const weeks = this.data()?.weekly ?? [];
    return Math.max(1, ...weeks.map((week) => week.total));
  });

  /** Governorates with reports first, busiest first, so the table reads like a ranking. */
  protected readonly governorates = computed<GovernorateInsight[]>(() =>
    [...(this.data()?.governorates ?? [])].sort((a, b) => b.total - a.total)
  );

  protected readonly governoratePeak = computed(() =>
    Math.max(1, ...this.governorates().map((row) => row.total))
  );

  ngOnInit(): void {
    this.reports.getInsights().subscribe({
      next: (value) => {
        this.data.set(value);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('تعذر تحميل المؤشرات.');
        this.loading.set(false);
      }
    });
  }

  /** Downloads the numbers as a CSV file the authority can open in Excel and hand over. */
  protected exportCsv(): void {
    this.exporting.set(true);
    this.exportError.set(null);

    this.reports.exportInsightsCsv().subscribe({
      next: (blob) => {
        // The file is dated in Cairo time, like the server's own filename.
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
        const name = `athar-report-${today}.csv`;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.click();
        URL.revokeObjectURL(url);
        this.exporting.set(false);
      },
      error: () => {
        this.exporting.set(false);
        this.exportError.set('تعذر تحميل ملف الأرقام. حاول تاني.');
      }
    });
  }

  /** Bar height as a share of the tallest week. */
  protected barHeight(week: WeeklyInsight): number {
    return Math.round((week.total / this.weekPeak()) * 100);
  }

  /** How much of a week's bar is missing-child reports, as a share of that bar. */
  protected missingShare(week: WeeklyInsight): number {
    return week.total === 0 ? 0 : (week.missing / week.total) * 100;
  }

  protected meterWidth(row: GovernorateInsight): number {
    return Math.round((row.total / this.governoratePeak()) * 100);
  }

  /** Hours read as days once they pass two days, which is how a person waits. */
  protected reviewTime(hours: number | null): string {
    if (hours === null) {
      return 'لا يوجد بعد';
    }

    if (hours < 1) {
      return 'أقل من ساعة';
    }

    if (hours < 48) {
      return this.duration(hours, 'ساعة', 'ساعتان', 'ساعات', 'ساعة');
    }

    return this.duration(Math.round((hours / 24) * 10) / 10, 'يوم', 'يومان', 'أيام', 'يومًا');
  }

  /** How long the oldest pending case has waited, in words. */
  protected waiting(days: number): string {
    if (days === 0) {
      return 'مقدَّم اليوم ولم يُراجع بعد';
    }

    if (days === 1) {
      return 'بانتظار المراجعة منذ يوم';
    }

    if (days === 2) {
      return 'بانتظار المراجعة منذ يومين';
    }

    if (days <= 10) {
      return `بانتظار المراجعة منذ ${days} أيام`;
    }

    return `بانتظار المراجعة منذ ${days} يومًا`;
  }

  /** Arabic counts: 1, 2, 3-10 and 11+ each take a different form of the noun. */
  private duration(value: number, one: string, two: string, few: string, many: string): string {
    if (!Number.isInteger(value)) {
      return `${value} ${one}`;
    }

    if (value === 1) {
      return one;
    }

    if (value === 2) {
      return two;
    }

    if (value >= 3 && value <= 10) {
      return `${value} ${few}`;
    }

    return `${value} ${many}`;
  }

  protected percent(value: number | null): string {
    return value === null ? 'لا يوجد بعد' : `${value}%`;
  }
}
