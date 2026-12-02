import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    data: {
      title: 'Administración'
    },
    children: [
      {
        path: '',
        redirectTo: 'sesiones',
        pathMatch: 'full'
      },
      {
        path: 'sesiones',
        loadComponent: () => import('./auth-logs/auth-logs.component').then(m => m.AuthLogsComponent),
        data: {
          title: 'Bitácora de sesiones'
        }
      },
      {
        path: 'usuarios',
        loadComponent: () => import('./users/users.component').then(m => m.UsersComponent),
        data: {
          title: 'Usuarios'
        }
      }
    ]
  }
];
