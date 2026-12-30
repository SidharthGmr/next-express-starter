import {
  Bell,
  FolderTree,
  Images,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MailPlus,
  Mails,
  Package,
  Tags,
  UserCog,
  Users,
} from 'lucide-react';
import { Roles } from '@pms/types';

export interface SideBarMenuDto {
  id: string;
  title: string;
  icon: any; // React component
  url: string;
  class?: string;
  /** Section heading the item is listed under; items without one go into a trailing unlabelled section. */
  group?: string;
  submenu?: SideBarSubMenuDto[];
  isActive?: boolean;
  role: string[];
}
export interface SideBarSubMenuDto {
  id: string;
  title: string;
  icon: any;
  url: string;
  class?: string;
  subsubmenu?: SideBarSubSubMenuDto[];
  role: string[];
  isActive?: boolean;
}

export interface SideBarSubSubMenuDto {
  id: string;
  title: string;
  icon: any;
  url: string;
  class?: string;
  role: string[];
  isActive?: boolean;
}

export const SideBarMenu: SideBarMenuDto[] = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    icon: LayoutDashboard,
    url: '/admin',
    group: 'Overview',
    isActive: false,
    role: [Roles.ADMIN],
  },
  {
    id: 'notifications',
    title: 'Notifications',
    icon: Bell,
    url: '/admin/notifications/',
    group: 'Overview',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'products',
    title: 'Products',
    icon: Package,
    group: 'Catalog',
    url: '/admin/products/',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'categories',
    title: 'Categories',
    icon: FolderTree,
    url: '/admin/categories/',
    group: 'Catalog',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'brand-names',
    title: 'Brands',
    icon: Tags,
    url: '/admin/brand-names/',
    group: 'Catalog',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'master-entries',
    title: 'Master Entries',
    icon: ListChecks,
    url: '/admin/master-entries/',
    group: 'Catalog',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'users',
    title: 'Users',
    icon: Users,
    url: '/admin/users/',
    group: 'People',
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'contact-messages',
    title: 'Contact Messages',
    icon: Inbox,
    url: '/admin/contact-messages/',
    group: 'People',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'subscribers',
    title: 'Subscribers',
    icon: MailPlus,
    url: '/admin/subscribers/',
    group: 'People',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'media',
    title: 'Media',
    icon: Images,
    url: '/admin/media/',
    group: 'Content',
    role: [Roles.SUPER_ADMIN, Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'email-templates',
    title: 'Email Templates',
    icon: Mails,
    url: '/admin/email-templates/',
    group: 'Content',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'all-users',
    title: 'All Users',
    icon: UserCog,
    url: '/superadmin/users/',
    group: 'Administration',
    role: [Roles.SUPER_ADMIN],
    isActive: false,
  },
];
