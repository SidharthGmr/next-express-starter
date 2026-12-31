import {
  CalendarDays,
  Gauge,
  Globe,
  Images,
  Inbox,
  LayoutDashboard,
  Link2,
  ListChecks,
  MailPlus,
  Mails,
  Settings2,
  Share2,
  UserCog,
  Users,
  Workflow,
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
  // {
  //   id: 'notifications',
  //   title: 'Notifications',
  //   icon: Bell,
  //   url: '/admin/notifications/',
  //   group: 'Overview',
  //   role: [Roles.ADMIN],
  //   isActive: false,
  // },
  // {
  //   id: 'products',
  //   title: 'Products',
  //   icon: Package,
  //   group: 'Catalog',
  //   url: '/admin/products/',
  //   role: [Roles.ADMIN],
  //   isActive: false,
  // },
  // {
  //   id: 'categories',
  //   title: 'Categories',
  //   icon: FolderTree,
  //   url: '/admin/categories/',
  //   group: 'Catalog',
  //   role: [Roles.ADMIN],
  //   isActive: false,
  // },
  // {
  //   id: 'brand-names',
  //   title: 'Brands',
  //   icon: Tags,
  //   url: '/admin/brand-names/',
  //   group: 'Catalog',
  //   role: [Roles.ADMIN],
  //   isActive: false,
  // },

  {
    id: 'smm-dashboard',
    title: 'SMM Dashboard',
    icon: Gauge,
    url: '/admin/smm-posts/dashboard/',
    group: 'Marketing',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'smm-posts',
    title: 'Social Posts',
    icon: Share2,
    url: '/admin/smm-posts/',
    group: 'Marketing',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'smm-calendar',
    title: 'Calendar',
    icon: CalendarDays,
    url: '/admin/smm-posts/calendar/',
    group: 'Marketing',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'smm-rules',
    title: 'Auto-Post Rules',
    icon: Workflow,
    url: '/admin/smm-posts/rules/',
    group: 'Marketing',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'smm-content',
    title: 'Website Content',
    icon: Globe,
    url: '/admin/smm-posts/content/',
    group: 'Marketing',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'smm-logs',
    title: 'Activity Logs',
    icon: ListChecks,
    url: '/admin/smm-posts/logs/',
    group: 'Marketing',
    role: [Roles.ADMIN],
    isActive: false,
  },
  {
    id: 'smm-connections',
    title: 'Connections',
    icon: Link2,
    url: '/admin/smm-posts/connections/',
    group: 'Marketing',
    role: [Roles.ADMIN],
    isActive: false,
  },

  {
    id: 'catalog-setup',
    title: 'Catalog Setup',
    icon: Settings2,
    url: '',
    group: 'Catalog',
    role: [Roles.ADMIN],
    isActive: true,
    submenu: [

      {
        id: 'contact-messages',
        title: 'Contact Messages',
        icon: Inbox,
        url: '/admin/contact-messages/',
        role: [Roles.ADMIN],
        isActive: false,
      },
      {
        id: 'subscribers',
        title: 'Subscribers',
        icon: MailPlus,
        url: '/admin/subscribers/',
        role: [Roles.ADMIN],
        isActive: false,
      },
      {
        id: 'master-entries',
        title: 'Master Entries',
        icon: ListChecks,
        url: '/admin/master-entries/',
        role: [Roles.ADMIN],
        isActive: false,
      },
      {
        id: 'users',
        title: 'Users',
        icon: Users,
        url: '/admin/users/',
        role: [Roles.SUPER_ADMIN, Roles.ADMIN],
        isActive: false,
      },
      {
        id: 'media',
        title: 'Media',
        icon: Images,
        url: '/admin/media/',
        role: [Roles.SUPER_ADMIN, Roles.ADMIN],
        isActive: false,
      },
      {
        id: 'email-templates',
        title: 'Email Templates',
        icon: Mails,
        url: '/admin/email-templates/',
        role: [Roles.ADMIN],
        isActive: false,
      },
      {
        id: 'all-users',
        title: 'All Users',
        icon: UserCog,
        url: '/superadmin/users/',
        role: [Roles.SUPER_ADMIN],
        isActive: false,
      },
    ],
  },






];
