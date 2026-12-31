import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import ISmmService from '@/services/interfaces/ISmmService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ContentFilterParams,
  CreateAutoPostRuleModel,
  CreateSmmPostModel,
  IngestContentModel,
  RetrySmmPostModel,
  ScheduleSmmPostModel,
  SmmJobFilterParams,
  SmmPostFilterParams,
  UpdateAutoPostRuleModel,
  UpdateSmmPostModel,
} from '@pms/types';

const smmService = () => container.get<ISmmService>(TYPES.ISmmService);

const invalidatePosts = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['smm-posts'] });
};

const invalidateConnections = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['smm-accounts'] });
  queryClient.invalidateQueries({ queryKey: ['smm-pages'] });
  queryClient.invalidateQueries({ queryKey: ['smm-status'] });
};

export const useSmmStatus = (enabled: boolean = true) =>
  useQuery({ queryKey: ['smm-status'], queryFn: () => smmService().getStatus(), enabled });

export const useSmmAccounts = (enabled: boolean = true) =>
  useQuery({ queryKey: ['smm-accounts'], queryFn: () => smmService().getAccounts(), enabled });

export const useSmmPages = (enabled: boolean = true) =>
  useQuery({ queryKey: ['smm-pages'], queryFn: () => smmService().getPages(), enabled });

export const useSyncSmmAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => smmService().syncAccount(id),
    onSettled: () => invalidateConnections(queryClient),
  });
};

export const useDisconnectSmmAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => smmService().disconnectAccount(id),
    onSettled: () => invalidateConnections(queryClient),
  });
};

export const useSetSmmPageActive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => smmService().setPageActive(id, isActive),
    onSettled: () => invalidateConnections(queryClient),
  });
};

export const useGetAllSmmPosts = (params?: SmmPostFilterParams, options?: { enabled?: boolean; refetchInterval?: number | false }) =>
  useQuery({
    queryKey: ['smm-posts', params],
    queryFn: () => smmService().getAllPosts(params),
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
  });

export const useGetSmmPostById = (id: string, enabled: boolean = true) =>
  useQuery({ queryKey: ['smm-posts', id], queryFn: () => smmService().getPostById(id), enabled: !!id && enabled });

export const useCreateSmmPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (model: CreateSmmPostModel) => smmService().createPost(model),
    onSettled: () => invalidatePosts(queryClient),
  });
};

export const useUpdateSmmPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, model }: { id: string; model: UpdateSmmPostModel }) => smmService().updatePost(id, model),
    onSettled: () => invalidatePosts(queryClient),
  });
};

export const useDeleteSmmPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => smmService().deletePost(id),
    onSettled: () => invalidatePosts(queryClient),
  });
};

export const usePublishSmmPostNow = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => smmService().publishNow(id),
    onSettled: () => invalidatePosts(queryClient),
  });
};

export const useScheduleSmmPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, model }: { id: string; model: ScheduleSmmPostModel }) => smmService().schedulePost(id, model),
    onSettled: () => invalidatePosts(queryClient),
  });
};

export const useCancelSmmPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => smmService().cancelPost(id),
    onSettled: () => invalidatePosts(queryClient),
  });
};

export const useRetrySmmPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, model }: { id: string; model?: RetrySmmPostModel }) => smmService().retryPost(id, model),
    onSettled: () => invalidatePosts(queryClient),
  });
};

export const useSmmDashboard = (options?: { refetchInterval?: number | false }) =>
  useQuery({
    queryKey: ['smm-dashboard'],
    queryFn: () => smmService().getDashboard(),
    refetchInterval: options?.refetchInterval ?? false,
  });

export const useSmmJobs = (params?: SmmJobFilterParams, options?: { refetchInterval?: number | false }) =>
  useQuery({
    queryKey: ['smm-jobs', params],
    queryFn: () => smmService().getJobs(params),
    refetchInterval: options?.refetchInterval ?? false,
  });

export const useSmmRules = () => useQuery({ queryKey: ['smm-rules'], queryFn: () => smmService().getRules() });

export const useCreateSmmRule = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (model: CreateAutoPostRuleModel) => smmService().createRule(model),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['smm-rules'] }),
  });
};

export const useUpdateSmmRule = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, model }: { id: string; model: UpdateAutoPostRuleModel }) => smmService().updateRule(id, model),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['smm-rules'] }),
  });
};

export const useDeleteSmmRule = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => smmService().deleteRule(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['smm-rules'] }),
  });
};

export const useSmmContent = (params?: ContentFilterParams, options?: { refetchInterval?: number | false }) =>
  useQuery({
    queryKey: ['smm-content', params],
    queryFn: () => smmService().getContent(params),
    refetchInterval: options?.refetchInterval ?? false,
  });

export const useIngestSmmContent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (model: IngestContentModel) => smmService().ingestContent(model),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['smm-content'] });
      invalidatePosts(queryClient);
    },
  });
};

export const useReprocessSmmContent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => smmService().reprocessContent(id),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['smm-content'] });
      invalidatePosts(queryClient);
    },
  });
};
