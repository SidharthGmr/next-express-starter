import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';

import IMasterEntryService from '@/services/interfaces/IMasterEntryService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreateMasterEntryModel, UpdateMasterEntryModel, MasterEntryFilterParams } from '@pms/types';

const entryService = () => container.get<IMasterEntryService>(TYPES.IMasterEntryService);

const invalidateMasterData = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['master-entries'] });
};

export const useGetAllMasterEntries = (params?: MasterEntryFilterParams, enabled: boolean = true) =>
  useQuery({
    queryKey: ['master-entries', params],
    queryFn: () => entryService().getAll(params),
    enabled,
  });

export const useGetMasterEntryById = (id: number | string, enabled: boolean = true) =>
  useQuery({
    queryKey: ['master-entries', id],
    queryFn: () => entryService().getById(id),
    enabled: !!id && enabled,
  });

export const useGetMasterEntryBySlug = (slug: string, enabled: boolean = true) =>
  useQuery({
    queryKey: ['master-entries', 'slug', slug],
    queryFn: () => entryService().getBySlug(slug),
    enabled: !!slug && enabled,
  });

export const useCreateMasterEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (model: CreateMasterEntryModel) => entryService().create(model),
    onSettled: () => invalidateMasterData(queryClient),
  });
};

export const useUpdateMasterEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, model }: { id: number | string; model: UpdateMasterEntryModel }) => entryService().update(id, model),
    onSettled: () => invalidateMasterData(queryClient),
  });
};

export const useDeleteMasterEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => entryService().delete(id),
    onSettled: () => invalidateMasterData(queryClient),
  });
};
