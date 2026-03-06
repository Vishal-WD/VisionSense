import { Routes } from '@angular/router';
import { LoginComponent } from './core/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { LiveViewComponent } from './features/live-view/live-view.component';
import { AnalyticsComponent } from './features/analytics/analytics.component';
import { inject } from '@angular/core';
import { Auth, user } from '@angular/fire/auth';
import { map } from 'rxjs';
import { Router } from '@angular/router';

// Simple Auth Guard inline
export const authGuard = () => {
  const auth = inject(Auth);
  const router = inject(Router);
  return user(auth).pipe(
    map(u => {
      if (u) return true;
      return router.createUrlTree(['/login']);
    })
  );
};

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { 
    path: 'dashboard', 
    component: DashboardComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'live', pathMatch: 'full' },
      { path: 'live', component: LiveViewComponent },
      { path: 'analytics', component: AnalyticsComponent }
    ]
  },
  { path: '**', redirectTo: '/login' }
];
