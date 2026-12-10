import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GOVERNORATES } from '../../core/constants';
import { ReportDto, ReportType } from '../../core/models/report.models';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-report-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './report-form.html'
})
export class ReportForm {
  private readonly builder = new FormBuilder();
  private readonly reports = inject(ReportService);

  protected readonly governorates = GOVERNORATES;
  protected readonly type = signal<ReportType>('Missing');
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorSummary = signal<string | null>(null);
  protected readonly created = signal<ReportDto | null>(null);
  protected readonly photoName = signal<string | null>(null);

  private photoFile: File | null = null;

  protected readonly form = this.builder.group(
    {
      childName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
      age: [null as number | null, [Validators.min(0), Validators.max(18)]],
      birthYear: [null as number | null, [Validators.min(1900), Validators.max(2100)]],
      gender: ['Unknown'],
      governorate: ['', [Validators.required]],
      area: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
      incidentDate: ['', [Validators.required, ReportForm.notInFuture]],
      incidentTime: [''],
      description: ['', [Validators.maxLength(2000)]],
      clothing: ['', [Validators.maxLength(500)]],
      reporterName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
      reporterPhone: ['', [Validators.required, Validators.pattern(/^[+0-9\s-]{7,20}$/)]],
      reporterRelation: ['']
    },
    { validators: [ReportForm.ageOrBirthYear] }
  );

  private static notInFuture(control: AbstractControl): ValidationErrors | null {
    if (!control.value) {
      return null;
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    return new Date(control.value as string) > today ? { futureDate: true } : null;
  }

  private static ageOrBirthYear(group: AbstractControl): ValidationErrors | null {
    const age = group.get('age')?.value;
    const birthYear = group.get('birthYear')?.value;

    // 0 is a real age (a child under one), so test for null instead of truthiness.
    return age != null || birthYear != null ? null : { ageOrBirthYear: true };
  }

  protected setType(value: ReportType): void {
    this.type.set(value);
  }

  protected onPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files.length > 0 ? input.files[0] : null;

    if (file && file.size > 5 * 1024 * 1024) {
      this.photoFile = null;
      this.photoName.set(null);
      input.value = '';
      this.errorSummary.set('حجم الصورة لازم يكون 5 ميجابايت أو أقل.');
      return;
    }

    this.photoFile = file;
    this.photoName.set(file ? file.name : null);
  }

  protected showError(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && (control.touched || this.submitted());
  }

  protected submit(): void {
    this.submitted.set(true);
    this.errorSummary.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorSummary.set(
        this.form.hasError('ageOrBirthYear')
          ? 'اكتب العمر أو سنة الميلاد، وراجع الحقول المعلّمة.'
          : 'راجع الحقول المعلّمة بالأحمر.'
      );
      return;
    }

    const value = this.form.getRawValue();
    const data = new FormData();

    data.append('Type', this.type());
    data.append('ChildName', value.childName ?? '');
    if (value.age != null) data.append('Age', String(value.age));
    if (value.birthYear != null) data.append('BirthYear', String(value.birthYear));
    data.append('Gender', value.gender ?? 'Unknown');
    data.append('Governorate', value.governorate ?? '');
    data.append('Area', value.area ?? '');
    data.append('IncidentDate', value.incidentDate ?? '');
    if (value.incidentTime) data.append('IncidentTime', value.incidentTime);
    if (value.description) data.append('Description', value.description);
    if (value.clothing) data.append('Clothing', value.clothing);
    data.append('ReporterName', value.reporterName ?? '');
    data.append('ReporterPhone', value.reporterPhone ?? '');
    if (value.reporterRelation) data.append('ReporterRelation', value.reporterRelation);
    if (this.photoFile) data.append('Photo', this.photoFile);

    this.saving.set(true);

    this.reports.createReport(data).subscribe({
      next: (report) => {
        this.created.set(report);
        this.saving.set(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: () => {
        this.saving.set(false);
        this.errorSummary.set('تعذر إرسال البلاغ. تحقق من البيانات وحاول مرة أخرى.');
      }
    });
  }

  protected startAnother(): void {
    this.created.set(null);
    this.submitted.set(false);
    this.errorSummary.set(null);
    this.photoFile = null;
    this.photoName.set(null);
    this.form.reset({
      childName: '',
      age: null,
      birthYear: null,
      gender: 'Unknown',
      governorate: '',
      area: '',
      incidentDate: '',
      incidentTime: '',
      description: '',
      clothing: '',
      reporterName: '',
      reporterPhone: '',
      reporterRelation: ''
    });
    this.type.set('Missing');
  }
}
