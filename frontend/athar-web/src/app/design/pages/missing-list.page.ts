import { Component, inject, signal } from '@angular/core';
import { PublicReportDto } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';
import { toCase } from '../data';
import { DcMissingList } from '../gen/missing-list/missing-list';
import { DcMobileMissingList } from '../gen/mobile-missing-list/mobile-missing-list';

/**
 * Missing children list. Pages come from the server: the first page loads with the route, and
 * «عرض المزيد» asks for the next one, so the list is not limited to whatever fits in one call.
 * The design's own search, filter and sort still work on everything loaded so far.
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
          @if (moreError()) {
            <p class="ml-more__err" role="alert">{{ moreError() }}</p>
          }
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

  constructor() {
    this.fetch(1, true);
  }

  protected loadMore(): void {
    if (this.loadingMore() || !this.hasMore()) {
      return;
    }

    this.fetch(this.page + 1, false);
  }

  private fetch(page: number, replace: boolean): void {
    if (replace) {
      this.loaded = [];
    }

    this.loadingMore.set(true);
    this.moreError.set(null);

    this.reports.getPublicReports({ page, pageSize: MissingListPage.PageSize }).subscribe({
      next: (res) => {
        const fresh = res.items.filter((r) => r.status !== 'Resolved');
        this.loaded = replace ? fresh : [...this.loaded, ...fresh];
        this.page = res.page;
        this.hasMore.set(res.hasNext);
        this.shown.set(this.loaded.length);
        this.total.set(res.totalCount);
        this.loadingMore.set(false);
        this.data.set({ cases: this.loaded.map((r, i) => toCase(r, i + 1)) });
      },
      error: () => {
        this.loadingMore.set(false);
        if (replace) {
          this.data.set({ cases: [] });
          return;
        }
        this.moreError.set('تعذر تحميل بلاغات أكثر. حاول تاني.');
      }
    });
  }
}
