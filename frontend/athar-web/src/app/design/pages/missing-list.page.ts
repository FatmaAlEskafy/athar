import { Component, inject, signal } from '@angular/core';
import { ReportService } from '../../core/services/report.service';
import { toCase } from '../data';
import { DcMissingList } from '../gen/missing-list/missing-list';
import { DcMobileMissingList } from '../gen/mobile-missing-list/mobile-missing-list';

/**
 * Missing children list. Loads the approved public reports (up to 50, newest first) and
 * lets the design's own logic search, filter, sort and page them in the browser.
 */
@Component({
  selector: 'page-missing-list',
  imports: [DcMissingList, DcMobileMissingList],
  template: `
    @if (data(); as props) {
      <div class="rsp-desk"><dc-missing-list [props]="props" /></div>
      <div class="rsp-mob"><dc-mobile-missing-list [props]="props" /></div>
    } @else {
      <div style="min-height: 70vh"></div>
    }
  `
})
export class MissingListPage {
  protected readonly data = signal<Record<string, unknown> | null>(null);

  constructor() {
    inject(ReportService)
      .getPublicReports({ page: 1, pageSize: 50 })
      .subscribe({
        next: (res) =>
          this.data.set({ cases: res.items.filter((r) => r.status !== 'Resolved').map((r, i) => toCase(r, i + 1)) }),
        error: () => this.data.set({ cases: [] })
      });
  }
}
