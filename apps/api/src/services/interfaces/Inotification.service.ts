import { ListResponseDto, NotificationDto, NotificationFilterParams } from '@pms/types';

export interface UserRegisteredNotice {
  userId: string;
  name: string;
  email: string;
  role: string;
}

export interface INotificationService {
  getAll(recipientId: string, filters?: NotificationFilterParams): Promise<ListResponseDto<NotificationDto>>;
  getUnreadCount(recipientId: string): Promise<number>;
  markRead(recipientId: string, ids?: number[]): Promise<number>;
  delete(id: number, recipientId: string): Promise<NotificationDto>;

  notifyUserRegistered(notice: UserRegisteredNotice): Promise<void>;
}
