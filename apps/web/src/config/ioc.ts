import 'reflect-metadata';

import { Container } from 'inversify';
import { TYPES } from './types';

import IAccountService from '@/services/interfaces/IAccountService';
import IDateTimeService from '@/services/interfaces/IDateTimeService';
import IErrorHandlerService from '@/services/interfaces/IErrorHandlerService';
import IHttpService from '@/services/interfaces/IHttpService';
import IUnitOfService from '@/services/interfaces/IUnitOfService';

import AccountService from '@/services/AccountService';
import BrandNameService from '@/services/BrandNameService';
import CategoryService from '@/services/CategoryService';
import DashboardService from '@/services/DashboardService';
import DateTimeService from '@/services/DateTimeService';
import EmailService from '@/services/EmailService';
import ErrorHandlerService from '@/services/ErrorHandlerService';
import HttpService from '@/services/HttpService';
import IBrandNameService from '@/services/interfaces/IBrandNameService';
import ICategoryService from '@/services/interfaces/ICategoryService';
import IDashboardService from '@/services/interfaces/IDashboardService';
import IEmailService from '@/services/interfaces/IEmailService';
import INewsletterService from '@/services/interfaces/INewsletterService';
import IProductService from '@/services/interfaces/IProductService';
import IUserListService from '@/services/interfaces/IUserListService.ts';
import NewsletterService from '@/services/NewsletterService';
import ProductService from '@/services/ProductService';
import MasterEntryService from '@/services/MasterEntryService';
import IMasterEntryService from '@/services/interfaces/IMasterEntryService';
import MediaService from '@/services/MediaService';
import IMediaService from '@/services/interfaces/IMediaService';
import ContactMessageService from '@/services/ContactMessageService';
import IContactMessageService from '@/services/interfaces/IContactMessageService';
import EmailTemplateService from '@/services/EmailTemplateService';
import IEmailTemplateService from '@/services/interfaces/IEmailTemplateService';
import SubscriberService from '@/services/SubscriberService';
import ISubscriberService from '@/services/interfaces/ISubscriberService';
import NotificationService from '@/services/NotificationService';
import INotificationService from '@/services/interfaces/INotificationService';
import SmmService from '@/services/SmmService';
import ISmmService from '@/services/interfaces/ISmmService';
import UnitOfService from '@/services/UnitOfService';
import UserListService from '@/services/UserListService';

// Singleton scope: every service is stateless (HttpService reads the token per call), and the
// default transient scope rebuilt the whole service graph on every container.get -
// which runs at the top of most hooks, i.e. on every render.
const container = new Container({ defaultScope: 'Singleton' });

container.bind<IHttpService>(TYPES.IHttpService).to(HttpService);
container.bind<IUnitOfService>(TYPES.IUnitOfService).to(UnitOfService);
container.bind<IAccountService>(TYPES.IAccountService).to(AccountService);
container.bind<IDateTimeService>(TYPES.IDateTimeService).to(DateTimeService);
container.bind<INewsletterService>(TYPES.INewsletterService).to(NewsletterService);
container.bind<IEmailService>(TYPES.IEmailService).to(EmailService);
container.bind<IErrorHandlerService>(TYPES.IErrorHandlerService).to(ErrorHandlerService);
container.bind<IUserListService>(TYPES.IUserListService).to(UserListService);
container.bind<IProductService>(TYPES.IProductService).to(ProductService);
container.bind<ICategoryService>(TYPES.ICategoryService).to(CategoryService);
container.bind<IBrandNameService>(TYPES.IBrandNameService).to(BrandNameService);
container.bind<IDashboardService>(TYPES.IDashboardService).to(DashboardService);
container.bind<IMasterEntryService>(TYPES.IMasterEntryService).to(MasterEntryService);
container.bind<IContactMessageService>(TYPES.IContactMessageService).to(ContactMessageService);
container.bind<IEmailTemplateService>(TYPES.IEmailTemplateService).to(EmailTemplateService);
container.bind<IMediaService>(TYPES.IMediaService).to(MediaService);
container.bind<ISubscriberService>(TYPES.ISubscriberService).to(SubscriberService);
container.bind<INotificationService>(TYPES.INotificationService).to(NotificationService);
container.bind<ISmmService>(TYPES.ISmmService).to(SmmService);

export { container };
