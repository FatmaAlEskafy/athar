import { environment } from '../../environments/environment';
import { PublicReportDto } from '../core/models/report.models';

/**
 * Turns public reports from the API into the shapes the design components already use
 * for their cards, so the design markup stays as it is.
 */

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Grey silhouette used when a report has no photo (same drawing as the design). */
export const NO_PHOTO =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 140'><rect width='120' height='140' fill='%23e4ebf4'/><circle cx='60' cy='58' r='20' fill='none' stroke='%238a9bb3' stroke-width='3'/><path d='M26 124c5-22 18-34 34-34s29 12 34 34' fill='none' stroke='%238a9bb3' stroke-width='3' stroke-linecap='round'/></svg>";

export function ageAr(age: number | null | undefined): string {
  if (age == null) return 'غير محدد';
  if (age === 0) return 'أقل من سنة';
  if (age === 1) return 'سنة واحدة';
  if (age === 2) return 'سنتان';
  return age <= 10 ? `${age} سنوات` : `${age} سنة`;
}

function ageEn(age: number | null | undefined): string {
  if (age == null) return 'Age unknown';
  return age === 1 ? '1 year' : `${age} years`;
}

export function daysSince(iso: string): number {
  const d = new Date(iso);
  const today = new Date();
  const a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const b = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.round((b - a) / 86400000));
}

/** «مفقود منذ …» text: 3 أيام، أسبوع، شهرين … */
export function sinceAr(days: number): string {
  if (days < 1) return 'اليوم';
  if (days === 1) return 'يوم';
  if (days === 2) return 'يومين';
  if (days < 7) return `${days} أيام`;
  if (days < 14) return 'أسبوع';
  if (days < 21) return 'أسبوعين';
  if (days < 30) return '3 أسابيع';
  if (days < 60) return 'شهر';
  if (days < 90) return 'شهرين';
  const months = Math.floor(days / 30);
  return months <= 10 ? `${months} أشهر` : `${months} شهرًا`;
}

function agoAr(days: number): string {
  return days < 1 ? 'اليوم' : `منذ ${sinceAr(days)}`;
}

function agoEn(days: number): string {
  if (days < 1) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 14) return `${days} days ago`;
  return `${Math.floor(days / 7)} weeks ago`;
}

export function dateAr(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Every photo of a report as a full URL, first one first (same rule as ReportService.photoUrls). */
function photosOf(r: PublicReportDto): string[] {
  const paths = r.photoUrls && r.photoUrls.length > 0 ? r.photoUrls : r.photoUrl ? [r.photoUrl] : [];
  return paths.map((path) => `${environment.apiOrigin}${path}`);
}

function photoOf(r: PublicReportDto): string {
  return photosOf(r)[0] || NO_PHOTO;
}

/** A found (closed) case is shown without the child's name or photo. */
function isClosed(r: PublicReportDto): boolean {
  return r.status === 'Resolved';
}

/** Missing-children list cards and the child page's «بلاغات أخرى». */
export function toCase(r: PublicReportDto, k: number) {
  const days = daysSince(r.incidentDate);
  const img = photoOf(r);
  return {
    k,
    id: r.publicId,
    href: `/missing/${r.publicId}`,
    name: r.childName,
    age: ageAr(r.age),
    ageN: r.age ?? -1,
    days,
    gov: r.governorate,
    since: sinceAr(days),
    date: dateAr(r.incidentDate),
    f: false,
    img,
    imgs: photosOf(r),
    avatar: img,
    alt: `صورة ${r.childName}`,
    ralt: `صورة ${r.childName}`
  };
}

/** Home page «أحدث البلاغات» cards, Arabic and English. */
export function toHomeCards(items: PublicReportDto[]) {
  const ar = items.map((r, i) => {
    const closed = isClosed(r);
    const days = daysSince(r.incidentDate);
    return {
      k: i + 1,
      status: closed ? 'found' : 'search',
      name: closed ? 'حالة مغلقة' : r.childName,
      meta: `${ageAr(r.age)} · ${r.governorate}`,
      time: agoAr(days),
      badge: closed ? 'تم العثور عليها' : 'قيد البحث',
      photo: closed ? NO_PHOTO : photoOf(r),
      alt: closed ? 'لا توجد صورة' : `صورة ${r.childName}`,
      linked: !closed,
      closed,
      href: closed ? '/missing' : `/missing/${r.publicId}`
    };
  });
  const en = items.map((r, i) => {
    const closed = isClosed(r);
    const days = daysSince(r.incidentDate);
    return {
      ...ar[i],
      name: closed ? 'Closed Case' : r.childName,
      meta: `${ageEn(r.age)} · ${r.governorate}`,
      time: agoEn(days),
      badge: closed ? 'Found' : 'Searching',
      alt: closed ? 'No photo' : `Photo of ${r.childName}`
    };
  });
  return { repAr: ar, repEn: en };
}

export { MONTHS_EN };
