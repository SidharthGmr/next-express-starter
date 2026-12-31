import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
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
import { injectable } from 'inversify';
import IHttpService from './interfaces/IHttpService';
import ISmmService from './interfaces/ISmmService';

@injectable()
export default class SmmService implements ISmmService {
  private readonly httpService: IHttpService;

  constructor(httpService = container.get<IHttpService>(TYPES.IHttpService)) {
    this.httpService = httpService;
  }

  getStatus(): Promise<AxiosResponse<Response<SmmStatusDto>>> {
    return this.httpService.call().get('/smm/facebook/status');
  }

  startOauth(redirectTo?: string): Promise<AxiosResponse<Response<SmmOauthStartDto>>> {
    return this.httpService.call().post('/smm/facebook/oauth/start', { redirectTo });
  }

  getAccounts(): Promise<AxiosResponse<Response<SocialAccountDto[]>>> {
    return this.httpService.call().get('/smm/facebook/accounts');
  }

  getPages(): Promise<AxiosResponse<Response<SocialPageDto[]>>> {
    return this.httpService.call().get('/smm/facebook/pages');
  }

  syncAccount(id: string): Promise<AxiosResponse<Response<SocialPageDto[]>>> {
    return this.httpService.call().post(`/smm/facebook/accounts/${id}/sync`);
  }

  disconnectAccount(id: string): Promise<AxiosResponse<Response<void>>> {
    return this.httpService.call().delete(`/smm/facebook/accounts/${id}`);
  }

  setPageActive(id: string, isActive: boolean): Promise<AxiosResponse<Response<SocialPageDto>>> {
    return this.httpService.call().patch(`/smm/facebook/pages/${id}/active`, { isActive });
  }

  getAllPosts(params?: SmmPostFilterParams): Promise<AxiosResponse<Response<ListResponseDto<SmmPostDto>>>> {
    return this.httpService.call().get('/smm/posts', { params });
  }

  getPostById(id: string): Promise<AxiosResponse<Response<SmmPostDto>>> {
    return this.httpService.call().get(`/smm/posts/${id}`);
  }

  createPost(model: CreateSmmPostModel): Promise<AxiosResponse<Response<SmmPostDto>>> {
    return this.httpService.call().post('/smm/posts', model);
  }

  updatePost(id: string, model: UpdateSmmPostModel): Promise<AxiosResponse<Response<SmmPostDto>>> {
    return this.httpService.call().put(`/smm/posts/${id}`, model);
  }

  deletePost(id: string): Promise<AxiosResponse<Response<void>>> {
    return this.httpService.call().delete(`/smm/posts/${id}`);
  }

  publishNow(id: string): Promise<AxiosResponse<Response<SmmPostDto>>> {
    return this.httpService.call().post(`/smm/posts/${id}/publish`);
  }

  schedulePost(id: string, model: ScheduleSmmPostModel): Promise<AxiosResponse<Response<SmmPostDto>>> {
    return this.httpService.call().post(`/smm/posts/${id}/schedule`, model);
  }

  cancelPost(id: string): Promise<AxiosResponse<Response<SmmPostDto>>> {
    return this.httpService.call().post(`/smm/posts/${id}/cancel`);
  }

  retryPost(id: string, model?: RetrySmmPostModel): Promise<AxiosResponse<Response<SmmPostDto>>> {
    return this.httpService.call().post(`/smm/posts/${id}/retry`, model ?? {});
  }

  getDashboard(): Promise<AxiosResponse<Response<SmmDashboardDto>>> {
    return this.httpService.call().get('/smm/dashboard');
  }

  getJobs(params?: SmmJobFilterParams): Promise<AxiosResponse<Response<ListResponseDto<SmmJobDto>>>> {
    return this.httpService.call().get('/smm/jobs', { params });
  }

  getRules(): Promise<AxiosResponse<Response<AutoPostRuleDto[]>>> {
    return this.httpService.call().get('/smm/rules');
  }

  getRuleById(id: string): Promise<AxiosResponse<Response<AutoPostRuleDto>>> {
    return this.httpService.call().get(`/smm/rules/${id}`);
  }

  createRule(model: CreateAutoPostRuleModel): Promise<AxiosResponse<Response<AutoPostRuleDto>>> {
    return this.httpService.call().post('/smm/rules', model);
  }

  updateRule(id: string, model: UpdateAutoPostRuleModel): Promise<AxiosResponse<Response<AutoPostRuleDto>>> {
    return this.httpService.call().put(`/smm/rules/${id}`, model);
  }

  deleteRule(id: string): Promise<AxiosResponse<Response<void>>> {
    return this.httpService.call().delete(`/smm/rules/${id}`);
  }

  getContent(params?: ContentFilterParams): Promise<AxiosResponse<Response<ListResponseDto<ContentItemDto>>>> {
    return this.httpService.call().get('/smm/content', { params });
  }

  getContentById(id: string): Promise<AxiosResponse<Response<ContentItemDto>>> {
    return this.httpService.call().get(`/smm/content/${id}`);
  }

  ingestContent(model: IngestContentModel): Promise<AxiosResponse<Response<ContentItemDto>>> {
    return this.httpService.call().post('/smm/content', model);
  }

  reprocessContent(id: string): Promise<AxiosResponse<Response<ContentItemDto>>> {
    return this.httpService.call().post(`/smm/content/${id}/reprocess`);
  }
}
