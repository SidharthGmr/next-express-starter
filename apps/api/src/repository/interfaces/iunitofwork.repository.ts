import { Prisma } from "@prisma/client";
import { IUserRepository } from "./iuser.repository";
import { IAccountRepository } from "./iaccount.repository";
import { ICategoryRepository } from "./icategory.repository";
import { IProductRepository } from "./iproduct.repository";
import { IDashboardRepository } from "./idashboard.repository";
import { IBrandNameRepository } from "./ibrand-name.repository";
import { IUserSessionRepository } from "./iuser-session.repository";
import { IMasterEntryRepository } from "./imaster-entry.repository";
import { IContactMessageRepository } from "./icontact-message.repository";
import { IEmailTemplateRepository } from "./iemail-template.repository";
import { ISubscriberRepository } from "./isubscriber.repository";
import { INotificationRepository } from "./inotification.repository";
import { ISocialRepository } from "./isocial.repository";
import { ISmmPostRepository } from "./ismm-post.repository";
import { IJobRepository } from "./ijob.repository";
import { ISmmRuleRepository } from "./ismm-rule.repository";
import { ISmmContentRepository } from "./ismm-content.repository";

export default interface IUnitOfWork {
  User: IUserRepository;
  Account: IAccountRepository;
  Category: ICategoryRepository;
  Product: IProductRepository;
  Dashboard: IDashboardRepository;
  BrandName: IBrandNameRepository;
  UserSession: IUserSessionRepository;
  MasterEntry: IMasterEntryRepository;
  ContactMessage: IContactMessageRepository;
  EmailTemplate: IEmailTemplateRepository;
  Subscriber: ISubscriberRepository;
  Notification: INotificationRepository;
  Social: ISocialRepository;
  SmmPost: ISmmPostRepository;
  Job: IJobRepository;
  SmmRule: ISmmRuleRepository;
  SmmContent: ISmmContentRepository;

  /**
   * Executes a set of operations within a database transaction.
   *
   * @param callback - A function that receives a Prisma transaction client and performs database operations.
   * @returns A promise that resolves to the result of the transaction.
   */
  transaction<T>(
    callback: (prisma: Prisma.TransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number }
  ): Promise<T>;
}
