import type { ApplicationStatus } from '../lib/constants';
import { apiClient } from './client';

export interface StatusHistoryEntry {
  status: ApplicationStatus;
  changedAt: string;
}

export interface Application {
  id: string;
  user: string;
  company: string;
  role: string;
  location?: string;
  jobUrl?: string;
  source?: string;
  salary?: string;
  status: ApplicationStatus;
  appliedDate?: string;
  followUpDate?: string;
  notes?: string;
  statusHistory?: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListApplicationsParams {
  status?: ApplicationStatus | '';
  q?: string;
  followUp?: 'overdue' | 'upcoming' | '';
  sort?: string;
  page?: number;
  limit?: number;
}

export interface ListApplicationsResponse {
  items: Application[];
  pagination: PaginationMeta;
}

export interface CreateApplicationPayload {
  company: string;
  role: string;
  location?: string;
  jobUrl?: string;
  source?: string;
  salary?: string;
  status?: ApplicationStatus;
  appliedDate?: string;
  followUpDate?: string;
  notes?: string;
}

export interface UpdateApplicationPayload {
  company?: string;
  role?: string;
  location?: string | null;
  jobUrl?: string | null;
  source?: string | null;
  salary?: string | null;
  status?: ApplicationStatus;
  appliedDate?: string | null;
  followUpDate?: string | null;
  notes?: string | null;
}

export interface UpcomingFollowUpItem {
  id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  followUpDate: string;
}

export interface WeeklyApplicationBucket {
  weekStart: string;
  count: number;
}

export interface ApplicationStats {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  responseRate: number;
  overdueFollowUps: number;
  upcomingFollowUps: UpcomingFollowUpItem[];
  weeklyApplications: WeeklyApplicationBucket[];
}

function cleanQueryParams(params: ListApplicationsParams): Record<string, string | number> {
  const cleaned: Record<string, string | number> = {};
  if (params.status) cleaned.status = params.status;
  if (params.q && params.q.trim().length > 0) cleaned.q = params.q.trim();
  if (params.followUp) cleaned.followUp = params.followUp;
  if (params.sort) cleaned.sort = params.sort;
  if (params.page !== undefined) cleaned.page = params.page;
  if (params.limit !== undefined) cleaned.limit = params.limit;
  return cleaned;
}

export async function fetchApplications(
  params: ListApplicationsParams = {},
): Promise<ListApplicationsResponse> {
  const response = await apiClient.get<ListApplicationsResponse>('/applications', {
    params: cleanQueryParams(params),
  });
  return response.data;
}

export async function fetchApplication(id: string): Promise<Application> {
  const response = await apiClient.get<{ application: Application }>(`/applications/${id}`);
  return response.data.application;
}

export async function createApplication(payload: CreateApplicationPayload): Promise<Application> {
  const response = await apiClient.post<{ application: Application }>('/applications', payload);
  return response.data.application;
}

export async function updateApplication(
  id: string,
  payload: UpdateApplicationPayload,
): Promise<Application> {
  const response = await apiClient.patch<{ application: Application }>(
    `/applications/${id}`,
    payload,
  );
  return response.data.application;
}

export async function deleteApplication(id: string): Promise<void> {
  await apiClient.delete(`/applications/${id}`);
}

export async function fetchApplicationStats(): Promise<ApplicationStats> {
  const response = await apiClient.get<{ stats: ApplicationStats }>('/applications/stats');
  return response.data.stats;
}
