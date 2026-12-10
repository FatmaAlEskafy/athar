import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GOVERNORATES } from '../../core/constants';
import { compressImage } from '../../core/utils/compress-image';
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
  protected readonly photos = signal<PickedPhoto[]>([]);
  protected readonly preparing = signal(false);

  protected readonly maxPhotos = 3;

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

  /** Takes the picked files (camera or gallery), shrinks them, and keeps up to three. */
  protected async onPickPhotos(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files ?? []);
    input.value = '';

    if (picked.length === 0) {
      return;
    }

    const room = this.maxPhotos - this.photos().length;

    if (room <= 0) {
      this.errorSummary.set('لحد 3 صور للبلاغ الواحد.');
      return;
    }

    const chosen = picked.slice(0, room);
    this.errorSummary.set(
      chosen.length < picked.length ? 'لحد 3 صور للبلاغ الواحد، واخدنا أول 3.' : null
    );
    this.preparing.set(true);

    const added: PickedPhoto[] = [];

    for (const file of chosen) {
      const prepared = await compressImage(file);

      if (prepared.size > 5 * 1024 * 1024) {
        this.errorSummary.set(`الصورة ${file.name} أكبر من 5 ميجابايت حتى بعد الضغط.`);
        continue;
      }

      added.push({
        file: prepared,
        preview: URL.createObjectURL(prepared),
        name: prepared.name
      });
    }

    this.photos.set([...this.photos(), ...added]);
    this.preparing.set(false);
  }

  protected removePhoto(index: number): void {
    const current = this.photos();
    URL.revokeObjectURL(current[index].preview);
    this.photos.set(current.filter((_, position) => position !== index));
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
    for (const photo of this.photos()) data.append('Photos', photo.file);

    this.saving.set(true);

    this.reports.createReport(data).subscribe({
      next: (report) => {
        this.created.set(report);
        this.saving.set(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (response) => {
        this.saving.set(false);

        // Show the server's own reason when it has one (a field message or a plain message),
        // instead of a generic line the reporter cannot act on.
        const body = response?.error;
        const fieldError = body?.errors
          ? (Object.values(body.errors as Record<string, string[]>)[0]?.[0] ?? null)
          : null;

        this.errorSummary.set(
          fieldError ?? body?.message ?? 'تعذر إرسال البلاغ. تحقق من البيانات وحاول مرة أخرى.'
        );
      }
    });
  }

  protected canAddPhotos(): boolean {
    return this.photos().length < this.maxPhotos && !this.preparing();
  }

  protected startAnother(): void {
    this.created.set(null);
    this.submitted.set(false);
    this.errorSummary.set(null);
    this.photos().forEach((photo) => URL.revokeObjectURL(photo.preview));
    this.photos.set([]);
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

interface PickedPhoto {
  file: File;
  preview: string;
  name: string;
}
