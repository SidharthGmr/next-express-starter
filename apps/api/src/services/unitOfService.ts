import { container } from "../config/ioc.config";
import { TYPES } from "../config/ioc.types";
import { IAccountService } from "./interfaces/Iaccount.service";
import IUnitOfService from "./interfaces/iunitof.service";
import { IUserService } from "./interfaces/Iuser.service";
import { ICategoryService } from "./interfaces/Icategory.service";
import { IProductService } from "./interfaces/Iproduct.service";
import { IDashboardService } from "./interfaces/Idashboard.service";
import { IBrandNameService } from "./interfaces/Ibrand-name.service";
import { IUserSessionService } from "./interfaces/Iuser-session.service";
import { IMasterEntryService } from "./interfaces/Imaster-entry.service";
import { IContactMessageService } from "./interfaces/Icontact-message.service";
import { IEmailTemplateService } from "./interfaces/Iemail-template.service";
import { ISubscriberService } from "./interfaces/Isubscriber.service";
import { INotificationService } from "./interfaces/Inotification.service";
import { IFacebookService } from "./interfaces/Ifacebook.service";
import { ISmmPostService } from "./interfaces/Ismm-post.service";
import { ISmmWorkerService } from "./interfaces/Ismm-worker.service";
import { ISmmRuleService } from "./interfaces/Ismm-rule.service";
import { ISmmContentService } from "./interfaces/Ismm-content.service";

export default class UnitOfService implements IUnitOfService {
  public User: IUserService;
  public Account: IAccountService;
  public Category: ICategoryService;
  public Product: IProductService;
  public Dashboard: IDashboardService;
  public BrandName: IBrandNameService;
  public UserSession: IUserSessionService;
  public MasterEntry: IMasterEntryService;
  public ContactMessage: IContactMessageService;
  public EmailTemplate: IEmailTemplateService;
  public Subscriber: ISubscriberService;
  public Notification: INotificationService;
  public Facebook: IFacebookService;
  public SmmPost: ISmmPostService;
  public SmmWorker: ISmmWorkerService;
  public SmmRule: ISmmRuleService;
  public SmmContent: ISmmContentService;

  constructor(
    user = container.get<IUserService>(TYPES.IUserService),
    account = container.get<IAccountService>(TYPES.IAccountService),
    category = container.get<ICategoryService>(TYPES.ICategoryService),
    product = container.get<IProductService>(TYPES.IProductService),
    dashboard = container.get<IDashboardService>(TYPES.IDashboardService),
    brandName = container.get<IBrandNameService>(TYPES.IBrandNameService),
    userSession = container.get<IUserSessionService>(TYPES.IUserSessionService),
    masterEntry = container.get<IMasterEntryService>(TYPES.IMasterEntryService),
    contactMessage = container.get<IContactMessageService>(TYPES.IContactMessageService),
    emailTemplate = container.get<IEmailTemplateService>(TYPES.IEmailTemplateService),
    subscriber = container.get<ISubscriberService>(TYPES.ISubscriberService),
    notification = container.get<INotificationService>(TYPES.INotificationService),
    facebook = container.get<IFacebookService>(TYPES.IFacebookService),
    smmPost = container.get<ISmmPostService>(TYPES.ISmmPostService),
    smmWorker = container.get<ISmmWorkerService>(TYPES.ISmmWorkerService),
    smmRule = container.get<ISmmRuleService>(TYPES.ISmmRuleService),
    smmContent = container.get<ISmmContentService>(TYPES.ISmmContentService),
  ) {
    this.User = user;
    this.Account = account;
    this.Category = category;
    this.Product = product;
    this.Dashboard = dashboard;
    this.BrandName = brandName;
    this.UserSession = userSession;
    this.MasterEntry = masterEntry;
    this.ContactMessage = contactMessage;
    this.EmailTemplate = emailTemplate;
    this.Subscriber = subscriber;
    this.Notification = notification;
    this.Facebook = facebook;
    this.SmmPost = smmPost;
    this.SmmWorker = smmWorker;
    this.SmmRule = smmRule;
    this.SmmContent = smmContent;
  }
}
