import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GOVERNORATES } from '../../core/constants';
import { Gender, PagedResult, PublicReportDto } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-missing-list',
  imports: [RouterLink, DatePipe, FormsModule],
  templateUrl: './missing-list.html'
})
export class MissingList implements OnInit {
  private readonly reports = inject(ReportService);

  protected readonly governorates = GOVERNORATES;
  protected readonly search = signal('');
  protected readonly governorate = signal('');
  protected readonly gender = signal<Gender | ''>('');
  protected readonly page = signal(1);
  protected readonly result = signal<PagedResult<PublicReportDto> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.reports
      .getPublicReports({
        search: this.search().trim() || undefined,
        governorate: this.governorate() || undefined,
        gender: this.gender(),
        page: this.page(),
        pageSize: 9
      })
      .subscribe({
        next: (response) => {
          this.result.set(response);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('تعذر تحميل البلاغات. حاول مرة أخرى.');
          this.loading.set(false);
        }
      });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected onGovernorate(event: Event): void {
    this.governorate.set((event.target as HTMLSelectElement).value);
  }

  protected onGender(event: Event): void {
    this.gender.set((event.target as HTMLSelectElement).value as Gender | '');
  }

  protected apply(): void {
    this.page.set(1);
    this.load();
  }

  protected reset(): void {
    this.search.set('');
    this.governorate.set('');
    this.gender.set('');
    this.page.set(1);
    this.load();
  }

  protected go(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected photo(report: PublicReportDto): string | null {
    return this.reports.photoUrl(report);
  }
}
