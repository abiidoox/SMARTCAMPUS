import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { staffGuard, superuserGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./layout/auth-layout/auth-layout').then((m) => m.AuthLayoutComponent),
    children: [
      {
        path: '',
        title: 'Se connecter · Smart Campus',
        loadComponent: () =>
          import('./features/auth/login-page').then((m) => m.LoginPageComponent),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/main-layout/main-layout').then((m) => m.MainLayoutComponent),
    children: [
      {
        path: '',
        title: 'Vue d’ensemble · Smart Campus',
        loadComponent: () =>
          import('./features/dashboard/dashboard-page').then(
            (m) => m.DashboardPageComponent,
          ),
      },
      {
        path: 'rooms',
        title: 'Salles · Smart Campus',
        loadComponent: () =>
          import('./features/rooms/rooms-page').then((m) => m.RoomsPageComponent),
      },
      {
        path: 'sensors',
        title: 'Capteurs · Smart Campus',
        loadComponent: () =>
          import('./features/sensors/sensors-page').then((m) => m.SensorsPageComponent),
      },
      {
        path: 'measurements',
        title: 'Mesures · Smart Campus',
        loadComponent: () =>
          import('./features/measurements/measurements-page').then(
            (m) => m.MeasurementsPageComponent,
          ),
      },
      {
        path: 'alerts',
        title: 'Alertes · Smart Campus',
        loadComponent: () =>
          import('./features/alerts/alerts-page').then((m) => m.AlertsPageComponent),
      },
      {
        path: 'resources',
        title: 'Ressources · Smart Campus',
        loadComponent: () =>
          import('./features/resources/resources-page').then(
            (m) => m.ResourcesPageComponent,
          ),
      },
      {
        path: 'students',
        title: 'Étudiants · Smart Campus',
        canActivate: [superuserGuard],
        loadComponent: () =>
          import('./features/students/students-page').then(
            (m) => m.StudentsPageComponent,
          ),
      },
      {
        path: 'monitoring',
        title: 'Supervision · Smart Campus',
        loadComponent: () =>
          import('./features/monitoring/monitoring-page').then(
            (m) => m.MonitoringPageComponent,
          ),
      },
      {
        path: 'simulator',
        title: 'Console du simulateur · Smart Campus',
        canActivate: [staffGuard],
        loadComponent: () =>
          import('./features/simulator/simulator-page').then((m) => m.SimulatorPageComponent),
      },
      {
        path: 'settings',
        title: 'Paramètres · Smart Campus',
        loadComponent: () =>
          import('./features/settings/settings-page').then(
            (m) => m.SettingsPageComponent,
          ),
      },
      {
        path: '**',
        title: 'Page introuvable · Smart Campus',
        loadComponent: () =>
          import('./features/not-found/not-found-page').then(
            (m) => m.NotFoundPageComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
