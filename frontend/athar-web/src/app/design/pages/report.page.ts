import { Component, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ReportService } from '../../core/services/report.service';
import { compressImage } from '../../core/utils/compress-image';
import { apiMessage } from '../api-errors';
import { DcMobileReport } from '../gen/mobile-report/mobile-report';
import { DcReport } from '../gen/report/report';

/** «أبلغ الآن». The design's form validates; sending goes to POST /api/reports. */
@Component({
  selector: 'page-report',
  imports: [DcReport, DcMobileReport],
  template: `
    <div class="rsp-desk"><dc-report [props]="props" /></div>
    <div class="rsp-mob"><dc-mobile-report [props]="props" /></div>
  `
})
export class ReportPage {
  private readonly reports = inject(ReportService);
  private readonly auth = inject(AuthService);

  protected readonly props = {
    reporterName: this.auth.currentUser()?.fullName ?? null,
    /** Phone photos are 3–8 MB; shrink each one in the browser before it is sent. */
    preparePhotos: (files: File[]): Promise<File[]> => Promise.all(files.map((file) => compressImage(file))),
    /** Resolves with the report number the server issued, or rejects with a message. */
    submitReport: (form: FormData): Promise<string> =>
      firstValueFrom(this.reports.createReport(form)).then(
        (created) => created.reportNumber,
        (err) => Promise.reject(apiMessage(err))
      )
  };
}
