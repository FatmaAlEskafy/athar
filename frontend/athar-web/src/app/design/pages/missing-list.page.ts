import { Component, inject, signal } from '@angular/core';
import { PublicReportDto } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';
import { toCase } from '../data';
import { DcMissingList } from '../gen/missing-list/missing-list';
import { DcMobileMissingList } from '../gen/mobile-missing-list/mobile-missing-list';

/** What the design's own filter controls hand over when the visitor changes one. */
interface DesignFilters {
  q?: string;
  gov?: string;
  age?: string;
  since?: string;
  sort?: string;
}

/** The age buckets the design offers, as the API's age range. */
const AGE_BUCKETS: Record<string, [number, number]> = {
  '0-4': [0, 4],
  '5-8': [5, 8],
  '9-12': [9, 12],
  '13-17': [13, 17]
};

/** The «مفقود منذ» buckets, as a day range the API understands. */
const SINCE_BUCKETS: Record<string, { sinceDays?: number; olderThanDays?: number }> = {
  '3': { sinceDays: 3 },
  '7': { sinceDays: 7 },
  '14': { sinceDays: 14 },
  '30': { sinceDays: 30 },
  '31+': { olderThanDays: 30 }
};

/**
 * Missing children list. The search box, the governorate filter and the other filters are
 * answered by the server: every change asks the API for the first page of the matching cases,
 * so a case that is not in the pages already loaded is still found. «عرض المزيد» asks for the
 * next page of the same search, and the counter shows how many cases match in total, not how
 * many happen to be loaded.
 */
@Component({
  selector: 'page-missing-list',
  imports: [DcMissingList, DcMobileMissingList],
  template: `
    @if (data(); as props) {
      <div class="rsp-desk"><dc-missing-list [props]="props" /></div>
      <div class="rsp-mob"><dc-mobile-missing-list [props]="props" /></div>

      @if (total() > 0) {
        <div dir="rtl" class="ml-more">
          <p class="ml-more__count">عرض {{ shown() }} من {{ total() }} بلاغ</p>
          @if (hasMore()) {
            <button type="button" class="ml-more__btn" [disabled]="loadingMore()" (click)="loadMore()">
              {{ loadingMore() ? 'جارٍ التحميل…' : 'عرض المزيد من البلاغات' }}
            </button>
          }
        </div>
      }

      @if (moreError()) {
        <div dir="rtl" class="ml-more">
          <p class="ml-more__err" role="alert">{{ moreError() }}</p>
        </div>
      }
    } @else {
      <div style="min-height: 70vh"></div>
    }
  `
})
export class MissingListPage {
  private readonly reports = inject(ReportService);

  private static readonly PageSize = 24;

  protected readonly data = signal<Record<string, unknown> | null>(null);
  protected readonly loadingMore = signal(false);
  protected readonly hasMore = signal(false);
  protected readonly shown = signal(0);
  protected readonly total = signal(0);
  protected readonly moreError = signal<string | null>(null);

  private page = 1;
  private loaded: PublicReportDto[] = [];
  private filters: DesignFilters = {};

  /** Answers the last request only: a slow reply for an old filter must not replace a newer one. */
  private latestRequest = 0;

  constructor() {
    this.fetch(1, true);
  }

  /** The design's controls call this instead of filtering the cases already in the browser. */
  protected readonly onFilterChange = (filters: DesignFilters): void => {
    this.filters = filters ?? {};
    this.fetch(1, true);
  };

  protected loadMore(): void {
    if (this.loadingMore() || !this.hasMore()) {
      return;
    }

    this.fetch(this.page + 1, false);
  }

  private fetch(page: number, replace: boolean): void {
    const request = ++this.latestRequest;

    if (replace) {
      this.loaded = [];
    }

    this.loadingMore.set(true);
    this.moreError.set(null);

    const query = this.query();

    this.reports
      .getPublicReports({ ...query, page, pageSize: MissingListPage.PageSize })
      .subscribe({
        next: (res) => {
          if (request !== this.latestRequest) {
            return;
          }

          this.loaded = replace ? res.items : [...this.loaded, ...res.items];
          this.page = res.page;
          this.hasMore.set(res.hasNext);
          this.shown.set(this.loaded.length);
          this.total.set(res.totalCount);
          this.loadingMore.set(false);
          this.data.set(this.props());
        },
        error: () => {
          if (request !== this.latestRequest) {
            return;
          }

          this.loadingMore.set(false);
          this.moreError.set(
            replace ? 'تعذر تحميل البلاغات. حاول تاني.' : 'تعذر تحميل بلاغات أكثر. حاول تاني.'
          );

          if (replace) {
            this.loaded = [];
            this.shown.set(0);
            this.total.set(0);
            this.hasMore.set(false);
            this.data.set(this.props());
          }
        }
      });
  }

  /** The design's controls, as the query the API takes. */
  private query(): {
    search?: string;
    governorate?: string;
    ageFrom?: number;
    ageTo?: number;
    sinceDays?: number;
    olderThanDays?: number;
    excludeResolved: boolean;
  } {
    const q = (this.filters.q ?? '').trim();
    const gov = this.filters.gov ?? '';
    const age = this.filters.age ? AGE_BUCKETS[this.filters.age] : undefined;
    const since = this.filters.since ? SINCE_BUCKETS[this.filters.since] : undefined;

    return {
      search: q || undefined,
      governorate: gov || undefined,
      ageFrom: age?.[0],
      ageTo: age?.[1],
      sinceDays: since?.sinceDays,
      olderThanDays: since?.olderThanDays,
      excludeResolved: true
    };
  }

  /** The cases plus the numbers and the callback the design's list component needs. */
  private props(): Record<string, unknown> {
    return {
      cases: this.loaded.map((r, i) => toCase(r, i + 1)),
      total: this.total(),
      serverFiltered: true,
      onFilterChange: this.onFilterChange
    };
  }
}
