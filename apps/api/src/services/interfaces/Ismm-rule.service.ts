import { AutoPostRuleDto, CreateAutoPostRuleModel, UpdateAutoPostRuleModel } from '@pms/types';

export interface ISmmRuleService {
  getAll(): Promise<AutoPostRuleDto[]>;
  getById(id: string): Promise<AutoPostRuleDto>;
  create(model: CreateAutoPostRuleModel, userId: string): Promise<AutoPostRuleDto>;
  update(id: string, model: UpdateAutoPostRuleModel): Promise<AutoPostRuleDto>;
  delete(id: string): Promise<void>;
}
