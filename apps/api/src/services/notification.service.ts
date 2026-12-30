import { ListResponseDto, NotificationDto, NotificationFilterParams, NotificationTypeEnum, CreateNotificationModel } from '@pms/types';
import { Role } from "@prisma/client";
import { inject, injectable } from "inversify";
import { TYPES } from "../config/ioc.types";

import NotFoundError from "../exceptions/not-found-error";

import type IUnitOfWork from "../repository/interfaces/iunitofwork.repository";
import logger from "../utils/logger";
import { INotificationService, UserRegisteredNotice } from "./interfaces/Inotification.service";

/**
 * In-app notifications. Every row belongs to exactly one recipient, so "tell the admins"
 * writes one row per admin and read state stays per person.
 *
 * The emit helpers never throw: they are called after a signup has already been
 * committed, and a failed notification must not undo or slow down the thing it reports.
 */

@injectable()
export class NotificationService implements INotificationService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) { }

  async getAll(recipientId: string, filters?: NotificationFilterParams): Promise<ListResponseDto<NotificationDto>> {
    return this.unitOfWork.Notification.findAll(recipientId, filters);
  }

  async getUnreadCount(recipientId: string): Promise<number> {
    return this.unitOfWork.Notification.countUnread(recipientId);
  }

  async markRead(recipientId: string, ids?: number[]): Promise<number> {
    return this.unitOfWork.Notification.markRead(recipientId, ids);
  }

  async delete(id: number, recipientId: string): Promise<NotificationDto> {
    const deleted = await this.unitOfWork.Notification.delete(id, recipientId);
    if (!deleted) throw new NotFoundError("Notification not found");
    return deleted;
  }

  // Admins are looked up per emit rather than cached: the app gains and loses admins, and a
  // stale list would quietly stop notifying somebody.
  private async adminIds(): Promise<string[]> {
    const admins = await this.unitOfWork.User.findAll({ role: Role.ADMIN, showAllRecords: true });
    return (admins.data ?? []).map((admin) => admin.userId).filter((userId): userId is string => !!userId);
  }

  private async write(notifications: CreateNotificationModel[], context: Record<string, unknown>): Promise<void> {
    try {
      await this.unitOfWork.Notification.createMany(notifications);
    } catch (error) {
      logger.error('notification write failed', { ...context, error: (error as Error)?.message });
    }
  }

  async notifyUserRegistered(notice: UserRegisteredNotice): Promise<void> {
    try {
      const adminIds = (await this.adminIds()).filter((id) => id !== notice.userId);
      if (adminIds.length === 0) return;

      await this.write(
        adminIds.map((recipientId) => ({
          recipientId,
          type: NotificationTypeEnum.UserRegistered,
          title: 'New user registered',
          message: `${notice.name} (${notice.email}) joined as ${notice.role.toLowerCase()}.`,
          link: '/admin/users/',
          metadata: { userId: notice.userId },
        })),
        { event: 'user-registered', userId: notice.userId }
      );
    } catch (error) {
      logger.error('user registered notification failed', { userId: notice.userId, error: (error as Error)?.message });
    }
  }
}
