import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { injectable } from 'inversify';

import IAccountService from './interfaces/IAccountService';
import IBrandNameService from './interfaces/IBrandNameService';
import ICategoryService from './interfaces/ICategoryService';
import IDashboardService from './interfaces/IDashboardService';
import IDateTimeService from './interfaces/IDateTimeService';
import IEmailService from './interfaces/IEmailService';
import IErrorHandlerService from './interfaces/IErrorHandlerService';
import IHttpService from './interfaces/IHttpService';
import INewsletterService from './interfaces/INewsletterService';
import IProductService from './interfaces/IProductService';
import IMasterEntryService from './interfaces/IMasterEntryService';
import IContactMessageService from './interfaces/IContactMessageService';
import IEmailTemplateService from './interfaces/IEmailTemplateService';
import IMediaService from './interfaces/IMediaService';
import ISubscriberService from './interfaces/ISubscriberService';
import INotificationService from './interfaces/INotificationService';
import IUnitOfService from './interfaces/IUnitOfService';
import IUserListService from './interfaces/IUserListService.ts';
import ISmmService from './interfaces/ISmmService';

@injectable()
export default class UnitOfService implements IUnitOfService {
  public HttpService: IHttpService;
  public AccountService: IAccountService;
  public DateTimeService: IDateTimeService;
  public NewsletterService: INewsletterService;
  public UserListService: IUserListService;
  public EmailService: IEmailService;
  public ErrorHandlerService: IErrorHandlerService;
  public ProductService: IProductService;
  public CategoryService: ICategoryService;
  public BrandNameService: IBrandNameService;
  public DashboardService: IDashboardService;
  public MasterEntryService: IMasterEntryService;
  public ContactMessageService: IContactMessageService;
  public EmailTemplateService: IEmailTemplateService;
  public MediaService: IMediaService;
  public SubscriberService: ISubscriberService;
  public NotificationService: INotificationService;
  public SmmService: ISmmService;

  constructor(
    httpService = container.get<IHttpService>(TYPES.IHttpService),
    accountService = container.get<IAccountService>(TYPES.IAccountService),
    dateTimeService = container.get<IDateTimeService>(TYPES.IDateTimeService),
    newsletterService = container.get<INewsletterService>(TYPES.INewsletterService),
    emailService = container.get<IEmailService>(TYPES.IEmailService),
    errorHandlerService = container.get<IErrorHandlerService>(TYPES.IErrorHandlerService),
    userListService = container.get<IUserListService>(TYPES.IUserListService),
    productService = container.get<IProductService>(TYPES.IProductService),
    categoryService = container.get<ICategoryService>(TYPES.ICategoryService),
    brandNameService = container.get<IBrandNameService>(TYPES.IBrandNameService),
    dashboardService = container.get<IDashboardService>(TYPES.IDashboardService),
    masterEntryService = container.get<IMasterEntryService>(TYPES.IMasterEntryService),
    contactMessageService = container.get<IContactMessageService>(TYPES.IContactMessageService),
    emailTemplateService = container.get<IEmailTemplateService>(TYPES.IEmailTemplateService),
    mediaService = container.get<IMediaService>(TYPES.IMediaService),
    subscriberService = container.get<ISubscriberService>(TYPES.ISubscriberService),
    notificationService = container.get<INotificationService>(TYPES.INotificationService),
    smmService = container.get<ISmmService>(TYPES.ISmmService),
  ) {
    this.HttpService = httpService;
    this.AccountService = accountService;
    this.DateTimeService = dateTimeService;
    this.NewsletterService = newsletterService;
    this.EmailService = emailService;
    this.ErrorHandlerService = errorHandlerService;
    this.UserListService = userListService;
    this.ProductService = productService;
    this.CategoryService = categoryService;
    this.BrandNameService = brandNameService;
    this.DashboardService = dashboardService;
    this.MasterEntryService = masterEntryService;
    this.ContactMessageService = contactMessageService;
    this.EmailTemplateService = emailTemplateService;
    this.MediaService = mediaService;
    this.SubscriberService = subscriberService;
    this.NotificationService = notificationService;
    this.SmmService = smmService;
  }
}
