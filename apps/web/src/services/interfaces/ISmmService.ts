import {
  AutoPostRuleDto,
  ContentFilterParams,
  ContentItemDto,
  CreateAutoPostRuleModel,
  CreateSmmPostModel,
  CustomResponse as Response,
  IngestContentModel,
  ListResponseDto,
  RetrySmmPostModel,
  ScheduleSmmPostModel,
  SmmDashboardDto,
  SmmJobDto,
  SmmJobFilterParams,
  SmmOauthStartDto,
  SmmPostDto,
  SmmPostFilterParams,
  SmmStatusDto,
  SocialAccountDto,
  SocialPageDto,
  UpdateAutoPostRuleModel,
  UpdateSmmPostModel,
} from '@pms/types';
import { AxiosResponse } from 'axios';

export default interface ISmmService {
  getStatus(): Promise<AxiosResponse<Response<SmmStatusDto>>>;
  startOauth(redirectTo?: string): Promise<AxiosResponse<Response<SmmOauthStartDto>>>;
  getAccounts(): Promise<AxiosResponse<Response<SocialAccountDto[]>>>;
  getPages(): Promise<AxiosResponse<Response<SocialPageDto[]>>>;
  syncAccount(id: string): Promise<AxiosResponse<Response<SocialPageDto[]>>>;
  disconnectAccount(id: string): Promise<AxiosResponse<Response<void>>>;
  setPageActive(id: string, isActive: boolean): Promise<AxiosResponse<Response<SocialPageDto>>>;

  getAllPosts(params?: SmmPostFilterParams): Promise<AxiosResponse<Response<ListResponseDto<SmmPostDto>>>>;
  getPostById(id: string): Promise<AxiosResponse<Response<SmmPostDto>>>;
  createPost(model: CreateSmmPostModel): Promise<AxiosResponse<Response<SmmPostDto>>>;
  updatePost(id: string, model: UpdateSmmPostModel): Promise<AxiosResponse<Response<SmmPostDto>>>;
  deletePost(id: string): Promise<AxiosResponse<Response<void>>>;
  publishNow(id: string): Promise<AxiosResponse<Response<SmmPostDto>>>;
  schedulePost(id: string, model: ScheduleSmmPostModel): Promise<AxiosResponse<Response<SmmPostDto>>>;
  cancelPost(id: string): Promise<AxiosResponse<Response<SmmPostDto>>>;
  retryPost(id: string, model?: RetrySmmPostModel): Promise<AxiosResponse<Response<SmmPostDto>>>;

  getDashboard(): Promise<AxiosResponse<Response<SmmDashboardDto>>>;
  getJobs(params?: SmmJobFilterParams): Promise<AxiosResponse<Response<ListResponseDto<SmmJobDto>>>>;

  getRules(): Promise<AxiosResponse<Response<AutoPostRuleDto[]>>>;
  getRuleById(id: string): Promise<AxiosResponse<Response<AutoPostRuleDto>>>;
  createRule(model: CreateAutoPostRuleModel): Promise<AxiosResponse<Response<AutoPostRuleDto>>>;
  updateRule(id: string, model: UpdateAutoPostRuleModel): Promise<AxiosResponse<Response<AutoPostRuleDto>>>;
  deleteRule(id: string): Promise<AxiosResponse<Response<void>>>;

  getContent(params?: ContentFilterParams): Promise<AxiosResponse<Response<ListResponseDto<ContentItemDto>>>>;
  getContentById(id: string): Promise<AxiosResponse<Response<ContentItemDto>>>;
  ingestContent(model: IngestContentModel): Promise<AxiosResponse<Response<ContentItemDto>>>;
  reprocessContent(id: string): Promise<AxiosResponse<Response<ContentItemDto>>>;
}
