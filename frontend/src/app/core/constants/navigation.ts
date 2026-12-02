import { IconName } from './icons';

export type NavRole = 'staff' | 'superuser';

export interface NavItem {
  label: string;
  icon: IconName;
  route: string;
  roles?: NavRole[];
  badge?: 'alerts';
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operations',
    items: [
      { label: 'Overview', icon: 'layout-dashboard', route: '/' },
      { label: 'Rooms', icon: 'door-open', route: '/rooms' },
      { label: 'Sensors', icon: 'radio', route: '/sensors' },
      { label: 'Measurements', icon: 'chart-line', route: '/measurements' },
      { label: 'Alerts', icon: 'bell', route: '/alerts', badge: 'alerts' },
      { label: 'Monitoring', icon: 'activity', route: '/monitoring' },
      { label: 'Simulator', icon: 'cpu', route: '/simulator', roles: ['staff', 'superuser'] },
    ],
  },
  {
    label: 'Campus',
    items: [
      { label: 'Resources', icon: 'book-open', route: '/resources' },
      {
        label: 'Students',
        icon: 'graduation-cap',
        route: '/students',
        roles: ['superuser'],
      },
    ],
  },
  {
    label: 'Administration',
    items: [{ label: 'Settings', icon: 'settings', route: '/settings' }],
  },
];
