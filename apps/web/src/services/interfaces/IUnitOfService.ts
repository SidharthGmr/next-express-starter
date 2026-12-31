import IAccountService from './IAccountService';
import IBrandNameService from './IBrandNameService';
import ICategoryService from './ICategoryService';
import IDashboardService from './IDashboardService';
import IDateTimeService from './IDateTimeService';
import IEmailService from './IEmailService';
import IErrorHandlerService from './IErrorHandlerService';
import IHttpService from './IHttpService';
import INewsletterService from './INewsletterService';
import IProductService from './IProductService';
import IMasterEntryService from './IMasterEntryService';
import IContactMessageService from './IContactMessageService';
import IEmailTemplateService from './IEmailTemplateService';
import IMediaService from './IMediaService';
import ISubscriberService from './ISubscriberService';
import INotificationService from './INotificationService';
import IUserListService from './IUserListService.ts';
import ISmmService from './ISmmService';

export default interface IUnitOfService {
  HttpService: IHttpService;
  AccountService: IAccountService;
  DateTimeService: IDateTimeService;
  NewsletterService: INewsletterService;
  EmailService: IEmailService;
  ErrorHandlerService: IErrorHandlerService;
  UserListService: IUserListService;
  ProductService: IProductService;
  CategoryService: ICategoryService;
  BrandNameService: IBrandNameService;
  DashboardService: IDashboardService;
  MasterEntryService: IMasterEntryService;
  ContactMessageService: IContactMessageService;
  EmailTemplateService: IEmailTemplateService;
  MediaService: IMediaService;
  SubscriberService: ISubscriberService;
  NotificationService: INotificationService;
  SmmService: ISmmService;
}
