export type ReportType = 'Missing' | 'Found';
export type ReportStatus = 'Pending' | 'Approved' | 'Rejected' | 'Matched' | 'Resolved';
export type Gender = 'Unknown' | 'Male' | 'Female';

export interface ReportDto {
  id: number;
  reportNumber: string;
  type: ReportType;
  childName: string;
  age?: number | null;
  birthYear?: number | null;
  gender: Gender;
  governorate: string;
  area: string;
  incidentDate: string;
  incidentTime?: string | null;
  description?: string | null;
  clothing?: string | null;
  photoUrl?: string | null;
  photoUrls?: string[];
  status: ReportStatus;
  reviewNote?: string | null;
  matchedReportId?: number | null;
  matchedReportNumber?: string | null;
  matchedAt?: string | null;
  duplicateOfReportId?: number | null;
  duplicateOfReportNumber?: string | null;
  duplicateScore?: number | null;
  createdAt: string;
  reviewedAt?: string | null;
  reporterName?: string | null;
  reporterPhone?: string | null;
  reporterRelation?: string | null;
}

/** What the public endpoints return: nothing beyond what anyone may see. */
export interface PublicReportDto {
  publicId: string;
  childName: string;
  age?: number | null;
  governorate: string;
  incidentDate: string;
  photoUrl?: string | null;
  photoUrls?: string[];
  status: ReportStatus;
}

export type ReportEventType = 'Created' | 'Approved' | 'Rejected' | 'Resolved' | 'Reopened' | 'Matched';

/** One line of a report's history, as the authority case page shows it. */
export interface ReportEvent {
  type: ReportEventType;
  note?: string | null;
  actorName?: string | null;
  createdAt: string;
}

/** The reporter's own view of one report, from the status lookup. */
export interface TrackedReport {
  reportNumber: string;
  type: ReportType;
  childName: string;
  status: ReportStatus;
  incidentDate: string;
  createdAt: string;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  publicId?: string | null;
}

/** A lead sent from a public case page: someone saying this case looks like theirs. */
export interface Lead {
  id: number;
  name: string;
  phone: string;
  note?: string | null;
  createdAt: string;
  isHandled: boolean;
  handledAt?: string | null;
}

/** What the public lead form sends. */
export interface CreateLeadRequest {
  name: string;
  phone: string;
  note: string;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface MatchReason {
  label: string;
  points: number;
  maxPoints: number;
}

export interface MatchCandidate {
  report: ReportDto;
  score: number;
  reasons: MatchReason[];
}

export interface ReportStats {
  pending: number;
  approved: number;
  rejected: number;
  matched: number;
  resolved: number;
  foundReports: number;
  totalMissing: number;
}

export interface WeeklyInsight {
  weekStart: string;
  missing: number;
  found: number;
  total: number;
}

export interface GovernorateInsight {
  governorate: string;
  missing: number;
  found: number;
  total: number;
  pending: number;
}

export interface OldestPending {
  id: number;
  reportNumber: string;
  childName: string;
  createdAt: string;
  daysWaiting: number;
}

export interface AuthorityInsights {
  weekly: WeeklyInsight[];
  governorates: GovernorateInsight[];
  medianReviewHours: number | null;
  decisions: number;
  approvals: number;
  rejections: number;
  approvalRate: number | null;
  rejectionRate: number | null;
  matchedPairs: number;
  matchRate: number | null;
  oldestPending: OldestPending | null;
  totalReports: number;
  totalMissing: number;
  totalFound: number;
}

export interface PublicReportQuery {
  search?: string;
  governorate?: string;
  gender?: Gender | '';
  ageFrom?: number | null;
  ageTo?: number | null;
  sinceDays?: number | null;
  olderThanDays?: number | null;
  excludeResolved?: boolean;
  page?: number;
  pageSize?: number;
}

export interface QueueQuery {
  search?: string;
  status?: ReportStatus | '';
  type?: ReportType | '';
  governorate?: string;
  page?: number;
  pageSize?: number;
}
