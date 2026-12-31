import { Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { container } from "../config/ioc.config";
import IUnitOfWork from "./interfaces/iunitofwork.repository";
import { IUserRepository } from "./interfaces/iuser.repository";
import { TYPES } from "../config/ioc.types";
import { IAccountRepository } from "./interfaces/iaccount.repository";
import { ICategoryRepository } from "./interfaces/icategory.repository";
import { IProductRepository } from "./interfaces/iproduct.repository";
import { IDashboardRepository } from "./interfaces/idashboard.repository";
import { IBrandNameRepository } from "./interfaces/ibrand-name.repository";
import { IUserSessionRepository } from "./interfaces/iuser-session.repository";
import { IMasterEntryRepository } from "./interfaces/imaster-entry.repository";
import { IContactMessageRepository } from "./interfaces/icontact-message.repository";
import { IEmailTemplateRepository } from "./interfaces/iemail-template.repository";
import { ISubscriberRepository } from "./interfaces/isubscriber.repository";
import { INotificationRepository } from "./interfaces/inotification.repository";
import { ISocialRepository } from "./interfaces/isocial.repository";
import { ISmmPostRepository } from "./interfaces/ismm-post.repository";
import { IJobRepository } from "./interfaces/ijob.repository";
import { ISmmRuleRepository } from "./interfaces/ismm-rule.repository";
import { ISmmContentRepository } from "./interfaces/ismm-content.repository";

export default class UnitOfWork implements IUnitOfWork {
  public User: IUserRepository;
  public Account: IAccountRepository;
  public Category: ICategoryRepository;
  public Product: IProductRepository;
  public Dashboard: IDashboardRepository;
  public BrandName: IBrandNameRepository;
  public UserSession: IUserSessionRepository;
  public MasterEntry: IMasterEntryRepository;
  public ContactMessage: IContactMessageRepository;
  public EmailTemplate: IEmailTemplateRepository;
  public Subscriber: ISubscriberRepository;
  public Notification: INotificationRepository;
  public Social: ISocialRepository;
  public SmmPost: ISmmPostRepository;
  public Job: IJobRepository;
  public SmmRule: ISmmRuleRepository;
  public SmmContent: ISmmContentRepository;

  constructor(
    user = container.get<IUserRepository>(TYPES.IUserRepository),
    account = container.get<IAccountRepository>(TYPES.IAccountRepository),
    category = container.get<ICategoryRepository>(TYPES.ICategoryRepository),
    product = container.get<IProductRepository>(TYPES.IProductRepository),
    dashboard = container.get<IDashboardRepository>(TYPES.IDashboardRepository),
    brandName = container.get<IBrandNameRepository>(TYPES.IBrandNameRepository),
    userSession = container.get<IUserSessionRepository>(TYPES.IUserSessionRepository),
    masterEntry = container.get<IMasterEntryRepository>(TYPES.IMasterEntryRepository),
    contactMessage = container.get<IContactMessageRepository>(TYPES.IContactMessageRepository),
    emailTemplate = container.get<IEmailTemplateRepository>(TYPES.IEmailTemplateRepository),
    subscriber = container.get<ISubscriberRepository>(TYPES.ISubscriberRepository),
    notification = container.get<INotificationRepository>(TYPES.INotificationRepository),
    social = container.get<ISocialRepository>(TYPES.ISocialRepository),
    smmPost = container.get<ISmmPostRepository>(TYPES.ISmmPostRepository),
    job = container.get<IJobRepository>(TYPES.IJobRepository),
    smmRule = container.get<ISmmRuleRepository>(TYPES.ISmmRuleRepository),
    smmContent = container.get<ISmmContentRepository>(TYPES.ISmmContentRepository),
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
    this.Social = social;
    this.SmmPost = smmPost;
    this.Job = job;
    this.SmmRule = smmRule;
    this.SmmContent = smmContent;
  }

  // Prisma's defaults (maxWait 2s / timeout 5s) are too tight for this app: the
  // database is remote, so a handful of sequential queries inside one interactive
  // transaction can exceed 5s and fail with "Transaction already closed".
  // Callers can still override either value.
  async transaction<T>(
    callback: (prisma: Prisma.TransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number }
  ): Promise<T> {
    return prisma.$transaction(callback, {
      maxWait: options?.maxWait ?? 10_000,
      timeout: options?.timeout ?? 20_000,
    });
  }
}
