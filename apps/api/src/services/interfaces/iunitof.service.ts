import { IAccountService } from "./Iaccount.service";
import { IUserService } from "./Iuser.service";
import { ICategoryService } from "./Icategory.service";
import { IProductService } from "./Iproduct.service";
import { IDashboardService } from "./Idashboard.service";
import { IBrandNameService } from "./Ibrand-name.service";
import { IUserSessionService } from "./Iuser-session.service";
import { IMasterEntryService } from "./Imaster-entry.service";
import { IContactMessageService } from "./Icontact-message.service";
import { IEmailTemplateService } from "./Iemail-template.service";
import { ISubscriberService } from "./Isubscriber.service";
import { INotificationService } from "./Inotification.service";
import { IFacebookService } from "./Ifacebook.service";
import { ISmmPostService } from "./Ismm-post.service";
import { ISmmWorkerService } from "./Ismm-worker.service";
import { ISmmRuleService } from "./Ismm-rule.service";
import { ISmmContentService } from "./Ismm-content.service";

export default interface IUnitOfService {
  User: IUserService;
  Account: IAccountService;
  Category: ICategoryService;
  Product: IProductService;
  Dashboard: IDashboardService;
  BrandName: IBrandNameService;
  UserSession: IUserSessionService;
  MasterEntry: IMasterEntryService;
  ContactMessage: IContactMessageService;
  EmailTemplate: IEmailTemplateService;
  Subscriber: ISubscriberService;
  Notification: INotificationService;
  Facebook: IFacebookService;
  SmmPost: ISmmPostService;
  SmmWorker: ISmmWorkerService;
  SmmRule: ISmmRuleService;
  SmmContent: ISmmContentService;
}
