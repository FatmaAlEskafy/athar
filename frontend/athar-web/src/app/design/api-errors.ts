import { HttpErrorResponse } from '@angular/common/http';

/** The API answers errors as { status, message, errors }. Pick the most useful sentence. */
export function apiMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'تعذّر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.';
    }
    const body = err.error as { message?: string; errors?: Record<string, string[] | string> } | null;
    const first = body?.errors ? Object.values(body.errors).flat()[0] : null;
    return (first as string) || body?.message || '';
  }
  return '';
}
