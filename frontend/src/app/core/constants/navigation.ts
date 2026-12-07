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
    label: 'Exploitation',
    items: [
      { label: 'Vue d’ensemble', icon: 'layout-dashboard', route: '/' },
      { label: 'Salles', icon: 'door-open', route: '/rooms' },
      { label: 'Capteurs', icon: 'radio', route: '/sensors' },
      { label: 'Mesures', icon: 'chart-line', route: '/measurements' },
      { label: 'Alertes', icon: 'bell', route: '/alerts', badge: 'alerts' },
      { label: 'Supervision', icon: 'activity', route: '/monitoring' },
      { label: 'Simulateur', icon: 'cpu', route: '/simulator', roles: ['staff', 'superuser'] },
    ],
  },
  {
    label: 'Campus',
    items: [
      { label: 'Ressources', icon: 'book-open', route: '/resources' },
      {
        label: 'Étudiants',
        icon: 'graduation-cap',
        route: '/students',
        roles: ['superuser'],
      },
    ],
  },
  {
    label: 'Administration',
    items: [{ label: 'Paramètres', icon: 'settings', route: '/settings' }],
  },
];
