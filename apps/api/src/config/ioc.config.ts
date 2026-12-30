import { Container } from 'inversify';
import { TYPES } from './ioc.types';

import IUnitOfService from '../services/interfaces/iunitof.service';
import IUnitOfWork from '../repository/interfaces/iunitofwork.repository';

import UnitOfService from '../services/unitOfService';
import UnitOfWork from '../repository/unitofwork.repository';
import { DateTimeService } from '../services/dateTime.service';

import { AccountController } from '../controllers/auth.controller';
import { UserController } from '../controllers/user.controller';
import { HealthController } from '../controllers/health.controller';
import { CategoryController } from '../controllers/category.controller';
import { ProductController } from '../controllers/product.controller';
import { DashboardController } from '../controllers/dashboard.controller';
import { BrandNameController } from '../controllers/brand-name.controller';

import { IAccountService } from '../services/interfaces/Iaccount.service';
import { IUserService } from '../services/interfaces/Iuser.service';
import { IDateTimeService } from '../services/interfaces/idatetime.service';
import { ICategoryService } from '../services/interfaces/Icategory.service';
import { IProductService } from '../services/interfaces/Iproduct.service';
import { IDashboardService } from '../services/interfaces/Idashboard.service';
import { IBrandNameService } from '../services/interfaces/Ibrand-name.service';

import AccountService from '../services/account.service';
import { UserService } from '../services/user.service';
import { CategoryService } from '../services/category.service';
import { ProductService } from '../services/product.service';
import { DashboardService } from '../services/dashboard.service';
import { BrandNameService } from '../services/brand-name.service';

import { AccountRepository } from '../repository/account.repository';
import { UserRepository } from '../repository/user.repository';
import { CategoryRepository } from '../repository/category.repository';
import { ProductRepository } from '../repository/product.repository';
import { DashboardRepository } from '../repository/dashboard.repository';
import { BrandNameRepository } from '../repository/brand-name.repository';

import { IAccountRepository } from '../repository/interfaces/iaccount.repository';
import { IUserRepository } from '../repository/interfaces/iuser.repository';
import { ICategoryRepository } from '../repository/interfaces/icategory.repository';
import { IProductRepository } from '../repository/interfaces/iproduct.repository';
import { IDashboardRepository } from '../repository/interfaces/idashboard.repository';
import { IBrandNameRepository } from '../repository/interfaces/ibrand-name.repository';
import { IUserSessionService } from '../services/interfaces/Iuser-session.service';
import { UserSessionService } from '../services/user-session.service';
import { IUserSessionRepository } from '../repository/interfaces/iuser-session.repository';
import { UserSessionRepository } from '../repository/user-session.repository';
import { MasterEntryController } from '../controllers/master-entry.controller';
import { IMasterEntryService } from '../services/interfaces/Imaster-entry.service';
import { MasterEntryService } from '../services/master-entry.service';
import { IMasterEntryRepository } from '../repository/interfaces/imaster-entry.repository';
import { MasterEntryRepository } from '../repository/master-entry.repository';
import { ContactMessageController } from '../controllers/contact-message.controller';
import { IContactMessageService } from '../services/interfaces/Icontact-message.service';
import { ContactMessageService } from '../services/contact-message.service';
import { IContactMessageRepository } from '../repository/interfaces/icontact-message.repository';
import { ContactMessageRepository } from '../repository/contact-message.repository';
import { EmailTemplateController } from '../controllers/email-template.controller';
import { IEmailTemplateService } from '../services/interfaces/Iemail-template.service';
import { EmailTemplateService } from '../services/email-template.service';
import { IEmailTemplateRepository } from '../repository/interfaces/iemail-template.repository';
import { EmailTemplateRepository } from '../repository/email-template.repository';
import { SubscriberController } from '../controllers/subscriber.controller';
import { ISubscriberService } from '../services/interfaces/Isubscriber.service';
import { SubscriberService } from '../services/subscriber.service';
import { ISubscriberRepository } from '../repository/interfaces/isubscriber.repository';
import { SubscriberRepository } from '../repository/subscriber.repository';
import { NotificationController } from '../controllers/notification.controller';
import { INotificationService } from '../services/interfaces/Inotification.service';
import { NotificationService } from '../services/notification.service';
import { INotificationRepository } from '../repository/interfaces/inotification.repository';
import { NotificationRepository } from '../repository/notification.repository';

export const container = new Container();

container.bind<HealthController>(TYPES.HealthController).to(HealthController);
container.bind<AccountController>(TYPES.AccountController).to(AccountController);
container.bind<UserController>(TYPES.UserController).to(UserController);
container.bind<CategoryController>(TYPES.CategoryController).to(CategoryController);
container.bind<ProductController>(TYPES.ProductController).to(ProductController);
container.bind<DashboardController>(TYPES.DashboardController).to(DashboardController);
container.bind<BrandNameController>(TYPES.BrandNameController).to(BrandNameController);
container.bind<MasterEntryController>(TYPES.MasterEntryController).to(MasterEntryController);
container.bind<ContactMessageController>(TYPES.ContactMessageController).to(ContactMessageController);
container.bind<EmailTemplateController>(TYPES.EmailTemplateController).to(EmailTemplateController);
container.bind<SubscriberController>(TYPES.SubscriberController).to(SubscriberController);
container.bind<NotificationController>(TYPES.NotificationController).to(NotificationController);

container.bind<IAccountService>(TYPES.IAccountService).to(AccountService);
container.bind<IUserService>(TYPES.IUserService).to(UserService);
container.bind<ICategoryService>(TYPES.ICategoryService).to(CategoryService);
container.bind<IProductService>(TYPES.IProductService).to(ProductService);
container.bind<IDashboardService>(TYPES.IDashboardService).to(DashboardService);
container.bind<IBrandNameService>(TYPES.IBrandNameService).to(BrandNameService);
container.bind<IUserSessionService>(TYPES.IUserSessionService).to(UserSessionService);
container.bind<IMasterEntryService>(TYPES.IMasterEntryService).to(MasterEntryService);
container.bind<IContactMessageService>(TYPES.IContactMessageService).to(ContactMessageService);
container.bind<IEmailTemplateService>(TYPES.IEmailTemplateService).to(EmailTemplateService);
container.bind<ISubscriberService>(TYPES.ISubscriberService).to(SubscriberService);
container.bind<INotificationService>(TYPES.INotificationService).to(NotificationService);

container.bind<IAccountRepository>(TYPES.IAccountRepository).to(AccountRepository);
container.bind<IUserRepository>(TYPES.IUserRepository).to(UserRepository);
container.bind<ICategoryRepository>(TYPES.ICategoryRepository).to(CategoryRepository);
container.bind<IProductRepository>(TYPES.IProductRepository).to(ProductRepository);
container.bind<IDashboardRepository>(TYPES.IDashboardRepository).to(DashboardRepository);
container.bind<IBrandNameRepository>(TYPES.IBrandNameRepository).to(BrandNameRepository);
container.bind<IUserSessionRepository>(TYPES.IUserSessionRepository).to(UserSessionRepository);
container.bind<IMasterEntryRepository>(TYPES.IMasterEntryRepository).to(MasterEntryRepository);
container.bind<IContactMessageRepository>(TYPES.IContactMessageRepository).to(ContactMessageRepository);
container.bind<IEmailTemplateRepository>(TYPES.IEmailTemplateRepository).to(EmailTemplateRepository);
container.bind<ISubscriberRepository>(TYPES.ISubscriberRepository).to(SubscriberRepository);
container.bind<INotificationRepository>(TYPES.INotificationRepository).to(NotificationRepository);

container.bind<IUnitOfService>(TYPES.IUnitOfService).to(UnitOfService);
container.bind<IUnitOfWork>(TYPES.IUnitOfWork).to(UnitOfWork);
container.bind<IDateTimeService>(TYPES.IDateTimeService).to(DateTimeService).inSingletonScope();
