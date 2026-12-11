import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthorityInsights,
  CreateLeadRequest,
  Lead,
  MatchCandidate,
  ReportEvent,
  PagedResult,
  PublicReportDto,
  PublicReportQuery,
  QueueQuery,
  ReportDto,
  ReportStats,
  TrackedReport
} from '../models/report.models';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl}/reports`;

  /** Turns the relative photo path the API returns into a full URL the browser can load. */
  photoUrl(report: { photoUrl?: string | null }): string | null {
    return report.photoUrl ? `${environment.apiOrigin}${report.photoUrl}` : null;
  }

  /** Every photo of a report as full URLs, first one first. */
  photoUrls(report: { photoUrls?: string[] | null; photoUrl?: string | null }): string[] {
    const paths =
      report.photoUrls && report.photoUrls.length > 0
        ? report.photoUrls
        : report.photoUrl
          ? [report.photoUrl]
          : [];

    return paths.map((path) => `${environment.apiOrigin}${path}`);
  }

  /** The reporter's own status page: the report number plus the phone on the report. */
  track(reportNumber: string, phone: string): Observable<TrackedReport> {
    return this.http.post<TrackedReport>(`${this.url}/track`, { reportNumber, phone });
  }

  getPublicReports(query: PublicReportQuery): Observable<PagedResult<PublicReportDto>> {
    let params = new HttpParams();

    if (query.search) params = params.set('search', query.search);
    if (query.governorate) params = params.set('governorate', query.governorate);
    if (query.gender) params = params.set('gender', query.gender);
    if (query.ageFrom != null) params = params.set('ageFrom', query.ageFrom);
    if (query.ageTo != null) params = params.set('ageTo', query.ageTo);
    if (query.sinceDays != null) params = params.set('sinceDays', query.sinceDays);
    if (query.olderThanDays != null) params = params.set('olderThanDays', query.olderThanDays);
    if (query.excludeResolved) params = params.set('excludeResolved', true);

    params = params.set('page', query.page ?? 1).set('pageSize', query.pageSize ?? 9);

    return this.http.get<PagedResult<PublicReportDto>>(`${this.url}/public`, { params });
  }

  getPublicReport(publicId: string): Observable<PublicReportDto> {
    return this.http.get<PublicReportDto>(`${this.url}/public/${encodeURIComponent(publicId)}`);
  }

  /** A family saying this case looks like theirs. Anonymous; the authority reads it back. */
  createLead(publicId: string, body: CreateLeadRequest): Observable<Lead> {
    return this.http.post<Lead>(`${this.url}/public/${encodeURIComponent(publicId)}/leads`, body);
  }

  /** The dashboard numbers as a CSV file, built server-side with a BOM so Excel reads the Arabic. */
  exportInsightsCsv(): Observable<Blob> {
    return this.http.get(`${this.url}/insights/export`, { responseType: 'blob' });
  }

  getLeads(reportId: number): Observable<Lead[]> {
    return this.http.get<Lead[]>(`${this.url}/${reportId}/leads`);
  }

  setLeadHandled(reportId: number, leadId: number, handled: boolean): Observable<Lead> {
    return this.http.post<Lead>(`${this.url}/${reportId}/leads/${leadId}/handled`, { handled });
  }

  createReport(form: FormData): Observable<ReportDto> {
    return this.http.post<ReportDto>(this.url, form);
  }

  getQueue(query: QueueQuery): Observable<PagedResult<ReportDto>> {
    let params = new HttpParams();

    if (query.search) params = params.set('search', query.search);
    if (query.status) params = params.set('status', query.status);
    if (query.type) params = params.set('type', query.type);
    if (query.governorate) params = params.set('governorate', query.governorate);

    params = params.set('page', query.page ?? 1).set('pageSize', query.pageSize ?? 10);

    return this.http.get<PagedResult<ReportDto>>(this.url, { params });
  }

  getReport(id: number): Observable<ReportDto> {
    return this.http.get<ReportDto>(`${this.url}/${id}`);
  }

  getMatches(id: number): Observable<MatchCandidate[]> {
    return this.http.get<MatchCandidate[]>(`${this.url}/${id}/matches`);
  }

  getStats(): Observable<ReportStats> {
    return this.http.get<ReportStats>(`${this.url}/stats`);
  }

  /** The authority dashboard: weekly series, governorate counts, timings, rates, oldest pending case. */
  getInsights(): Observable<AuthorityInsights> {
    return this.http.get<AuthorityInsights>(`${this.url}/insights`);
  }

  approve(id: number, note: string | null): Observable<ReportDto> {
    return this.http.post<ReportDto>(`${this.url}/${id}/approve`, { note });
  }

  reject(id: number, note: string): Observable<ReportDto> {
    return this.http.post<ReportDto>(`${this.url}/${id}/reject`, { note });
  }

  resolve(id: number, note: string | null): Observable<ReportDto> {
    return this.http.post<ReportDto>(`${this.url}/${id}/resolve`, { note });
  }

  getEvents(id: number): Observable<ReportEvent[]> {
    return this.http.get<ReportEvent[]>(`${this.url}/${id}/events`);
  }

  /** Confirms one suggested case as the same child: both reports become Matched and link. */
  confirmMatch(id: number, candidateId: number, note: string | null): Observable<ReportDto> {
    return this.http.post<ReportDto>(`${this.url}/${id}/match`, { candidateId, note });
  }

  /** Undoes a decision and puts the report back in the queue. The reason is required. */
  reopen(id: number, note: string): Observable<ReportDto> {
    return this.http.post<ReportDto>(`${this.url}/${id}/reopen`, { note });
  }
}
