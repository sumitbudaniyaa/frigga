import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createApplication,
  deleteApplication,
  fetchApplication,
  fetchApplications,
  fetchApplicationStats,
  updateApplication,
  type Application,
  type CreateApplicationPayload,
  type ListApplicationsParams,
  type ListApplicationsResponse,
  type UpdateApplicationPayload,
} from '../api/applications';

export const applicationKeys = {
  all: ['applications'] as const,
  lists: () => [...applicationKeys.all, 'list'] as const,
  list: (params: ListApplicationsParams) => [...applicationKeys.lists(), params] as const,
  details: () => [...applicationKeys.all, 'detail'] as const,
  detail: (id: string) => [...applicationKeys.details(), id] as const,
  stats: () => [...applicationKeys.all, 'stats'] as const,
};

export function useApplications(params: ListApplicationsParams = {}) {
  return useQuery({
    queryKey: applicationKeys.list(params),
    queryFn: () => fetchApplications(params),
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: applicationKeys.detail(id),
    queryFn: () => fetchApplication(id),
    enabled: Boolean(id),
  });
}

export function useStats() {
  return useQuery({
    queryKey: applicationKeys.stats(),
    queryFn: fetchApplicationStats,
  });
}

export function useCreateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateApplicationPayload) => createApplication(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(applicationKeys.detail(created.id), created);
      queryClient.invalidateQueries({ queryKey: applicationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: applicationKeys.stats() });
    },
  });
}

interface UpdateVariables {
  id: string;
  payload: UpdateApplicationPayload;
}

interface UpdateOptimisticContext {
  previousLists: Array<[readonly unknown[], ListApplicationsResponse | undefined]>;
  previousDetail: Application | undefined;
}

function applyOptimisticFields(app: Application, payload: UpdateApplicationPayload): Application {
  const next: Application = { ...app };
  if (payload.company !== undefined) next.company = payload.company;
  if (payload.role !== undefined) next.role = payload.role;
  if (payload.status !== undefined) next.status = payload.status;
  if (payload.location !== undefined) next.location = payload.location ?? undefined;
  if (payload.jobUrl !== undefined) next.jobUrl = payload.jobUrl ?? undefined;
  if (payload.source !== undefined) next.source = payload.source ?? undefined;
  if (payload.salary !== undefined) next.salary = payload.salary ?? undefined;
  if (payload.appliedDate !== undefined) next.appliedDate = payload.appliedDate ?? undefined;
  if (payload.followUpDate !== undefined) next.followUpDate = payload.followUpDate ?? undefined;
  if (payload.notes !== undefined) next.notes = payload.notes ?? undefined;
  return next;
}

export function useUpdateApplication() {
  const queryClient = useQueryClient();

  return useMutation<Application, unknown, UpdateVariables, UpdateOptimisticContext>({
    mutationFn: ({ id, payload }) => updateApplication(id, payload),
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: applicationKeys.all });

      const previousLists = queryClient.getQueriesData<ListApplicationsResponse>({
        queryKey: applicationKeys.lists(),
      });
      const previousDetail = queryClient.getQueryData<Application>(applicationKeys.detail(id));

      for (const [queryKey, data] of previousLists) {
        if (!data) continue;
        queryClient.setQueryData<ListApplicationsResponse>(queryKey, {
          ...data,
          items: data.items.map((item) =>
            item.id === id ? applyOptimisticFields(item, payload) : item,
          ),
        });
      }

      if (previousDetail) {
        queryClient.setQueryData<Application>(
          applicationKeys.detail(id),
          applyOptimisticFields(previousDetail, payload),
        );
      }

      return { previousLists, previousDetail };
    },
    onError: (_err, { id }, context) => {
      if (!context) return;
      for (const [queryKey, data] of context.previousLists) {
        queryClient.setQueryData(queryKey, data);
      }
      if (context.previousDetail !== undefined) {
        queryClient.setQueryData(applicationKeys.detail(id), context.previousDetail);
      }
    },
    onSuccess: (updated, { id }) => {
      queryClient.setQueryData(applicationKeys.detail(id), updated);
    },
    onSettled: (_data, _err, { id }) => {
      queryClient.invalidateQueries({ queryKey: applicationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: applicationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: applicationKeys.stats() });
    },
  });
}

export function useDeleteApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteApplication(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: applicationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: applicationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: applicationKeys.stats() });
    },
  });
}
