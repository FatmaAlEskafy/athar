import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PublicReportDto } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-child-detail',
  imports: [RouterLink, DatePipe],
  templateUrl: './child-detail.html'
})
export class ChildDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly reports = inject(ReportService);

  protected readonly report = signal<PublicReportDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.error.set('هذا البلاغ غير متاح.');
      this.loading.set(false);
      return;
    }

    this.reports.getPublicReport(id).subscribe({
      next: (response) => {
        this.report.set(response);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('هذا البلاغ غير متاح.');
        this.loading.set(false);
      }
    });
  }

  protected photo(): string | null {
    const current = this.report();
    return current ? this.reports.photoUrl(current) : null;
  }
}
