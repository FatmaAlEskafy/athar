import { Component, inject, signal } from '@angular/core';
import { ReportService } from '../../core/services/report.service';
import { toHomeCards } from '../data';
import { DcMain } from '../gen/main/main';
import { DcMobile } from '../gen/mobile/mobile';

/** Home page. «أحدث البلاغات» shows the latest approved public reports from the API. */
@Component({
  selector: 'page-main',
  imports: [DcMain, DcMobile],
  template: `
    <div class="rsp-desk"><dc-main [props]="cards()" /></div>
    <div class="rsp-mob"><dc-mobile [props]="cards()" /></div>
  `
})
export class HomePage {
  protected readonly cards = signal<Record<string, unknown>>({ repAr: [], repEn: [] });

  constructor() {
    inject(ReportService)
      .getPublicReports({ page: 1, pageSize: 4 })
      .subscribe({ next: (res) => this.cards.set(toHomeCards(res.items)), error: () => {} });
  }
}
