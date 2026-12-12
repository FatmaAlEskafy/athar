import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { GOVERNORATES, STATUS_LABELS, TYPE_LABELS } from '../../core/constants';
import { GovernorateInsight, PagedResult, ReportDto, ReportStats, ReportStatus, ReportType } from '../../core/models/report.models';
import { AuthService } from '../../core/services/auth.service';
import { ReportService } from '../../core/services/report.service';
import { GovernorateMap } from './governorate-map';

@Component({
  selector: 'app-authority-queue',
  imports: [RouterLink, DatePipe, FormsModule, GovernorateMap],
  templateUrl: './authority-queue.html',
  styleUrl: './authority-reports.component.scss',
})
export class AuthorityQueue implements OnInit {
  private readonly auth = inject(AuthService);

  /** Account management is for the admin role only, so the link is hidden from a reviewer. */
  protected readonly isAdmin = this.auth.isAdmin;

  private readonly reports = inject(ReportService);
  private readonly route = inject(ActivatedRoute);

  protected readonly governorates = GOVERNORATES;

  protected readonly stats = signal<ReportStats | null>(null);
  protected readonly result = signal<PagedResult<ReportDto> | null>(null);
  // A link from the dashboard names a governorate and means "show me that governorate",
  // so it opens on every status there rather than the default pending-only queue.
  protected readonly status = signal<ReportStatus | ''>(
    this.route.snapshot.queryParamMap.get('governorate') ? '' : 'Pending',
  );
  protected readonly type = signal<ReportType | ''>('');
  protected readonly search = signal('');
  protected readonly governorate = signal(
    this.route.snapshot.queryParamMap.get('governorate') ?? '',
  );
  protected readonly mapCounts = signal<GovernorateInsight[]>([]);

  /** The five busiest governorates, as text next to the map and as another way to filter. */
  protected readonly topGovernorates = computed(() =>
    [...this.mapCounts()]
      .filter((row) => row.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5),
  );
  protected readonly page = signal(1);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly statusLabels = STATUS_LABELS;
  protected readonly typeLabels = TYPE_LABELS;

  ngOnInit(): void {
    this.loadStats();
    this.loadMap();
    this.load();
  }

  /** Counts per governorate for the map, which is also how the map shades each shape. */
  protected loadMap(): void {
    this.reports.getInsights().subscribe({
      next: (value) => this.mapCounts.set(value.governorates),
      error: () => this.mapCounts.set([]),
    });
  }

  /** A click on the map filters the list; clicking the same governorate again clears it. */
  protected onPickGovernorate(name: string | null): void {
    this.governorate.set(name ?? '');
    this.page.set(1);
    this.load();
  }

  protected onGovernorate(event: Event): void {
    this.governorate.set((event.target as HTMLSelectElement).value);
  }

  protected clearGovernorate(): void {
    this.governorate.set('');
    this.page.set(1);
    this.load();
  }

  protected loadStats(): void {
    this.reports.getStats().subscribe({
      next: (value) => this.stats.set(value),
      error: () => this.stats.set(null),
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
        governorate: this.governorate() || undefined,
        page: this.page(),
        pageSize: 10,
      })
      .subscribe({
        next: (response) => {
          this.result.set(response);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('تعذر تحميل البلاغات.');
          this.loading.set(false);
        },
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
