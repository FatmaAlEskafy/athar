import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicReportDto } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe],
  templateUrl: './home.html'
})
export class Home implements OnInit {
  private readonly reports = inject(ReportService);

  protected readonly isEnglish = signal(false);
  protected readonly cases = signal<PublicReportDto[]>([]);
  protected readonly totalCases = signal(0);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.reports.getPublicReports({ page: 1, pageSize: 3 }).subscribe({
      next: (result) => {
        this.cases.set(result.items);
        this.totalCases.set(result.totalCount);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  protected photo(report: PublicReportDto): string | null {
    return this.reports.photoUrl(report);
  }

  protected setLanguage(english: boolean): void {
    this.isEnglish.set(english);
  }
}
