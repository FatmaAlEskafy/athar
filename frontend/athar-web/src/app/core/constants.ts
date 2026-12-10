import { Gender, ReportStatus, ReportType } from './models/report.models';

export const GOVERNORATES: string[] = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الدقهلية', 'الشرقية', 'الغربية',
  'المنوفية', 'البحيرة', 'كفر الشيخ', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس',
  'شمال سيناء', 'جنوب سيناء', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج',
  'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح'
];

export const GENDER_LABELS: Record<Gender, string> = {
  Unknown: 'غير محدد',
  Male: 'ذكر',
  Female: 'أنثى'
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
  Pending: 'قيد المراجعة',
  Approved: 'معتمد',
  Rejected: 'مرفوض',
  Matched: 'مطابقة محتملة',
  Resolved: 'تم العثور'
};

export const TYPE_LABELS: Record<ReportType, string> = {
  Missing: 'طفل مفقود',
  Found: 'طفل معثور عليه'
};
