import { Routes } from '@angular/router';
import { onboardingGuard } from './guards/onboarding-guard';
import { canActivate, redirectUnauthorizedTo } from '@angular/fire/auth-guard';

const redirectUnauthorizedToLogin = () => redirectUnauthorizedTo(['login']);

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.page').then(m => m.LoginPage)
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register/register.page').then(m => m.RegisterPage)
  },
  {
    path: 'onboarding-step1',
    loadComponent: () => import('./tabs/tab1/tab1.page').then(m => m.Tab1Page),
    ...canActivate(redirectUnauthorizedToLogin)
  },
  {
    path: 'onboarding-step2',
    loadComponent: () => import('./tabs/tab2/tab2.page').then(m => m.Tab2Page),
    ...canActivate(redirectUnauthorizedToLogin)
  },
  {
    path: 'ajustes',
    loadComponent: () => import('./ajustes/ajustes.page').then(m => m.AjustesPage),
    ...canActivate(redirectUnauthorizedToLogin)
  },
  {
    path: 'tabs',
    loadComponent: () => import('./tabs/tabs.page').then(m => m.TabsPage),
    canActivate: [onboardingGuard],
    children: [
      {
        path: 'tab3',
        loadComponent: () => import('./tabs/tab3/tab3.page').then(m => m.Tab3Page)
      },
      {
        path: 'tab4',
        loadComponent: () => import('./tabs/tab4/tab4.page').then(m => m.Tab4Page)
      },
      {
        path: 'chats',
        loadComponent: () => import('./tabs/chats/chats.page').then(m => m.ChatsPage)
      },
      {
        path: 'perfil',
        loadComponent: () => import('./tabs/perfil/perfil.page').then(m => m.PerfilPage)
      },
      {
        path: '',
        redirectTo: 'tab3',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
