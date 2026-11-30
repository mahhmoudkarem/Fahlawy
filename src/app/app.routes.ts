import { Routes, CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { StoreService } from './core/store.service';

const onboarded: CanActivateFn = () =>
  inject(StoreService).settings().onboarded || inject(Router).parseUrl('/welcome');

const page = (path: string, load: Routes[number]['loadComponent'], guard = true): Routes[number] =>
  ({ path, loadComponent: load, ...(guard ? { canActivate: [onboarded] } : {}) });

export const routes: Routes = [
  page('welcome', () => import('./pages/onboarding/onboarding').then(m => m.OnboardingPage), false),
  page('', () => import('./pages/home/home').then(m => m.HomePage)),
  page('checkin', () => import('./pages/checkin/checkin').then(m => m.CheckinPage)),
  page('chat', () => import('./pages/chat/chat').then(m => m.ChatPage)),
  page('suggest', () => import('./pages/suggest/suggest').then(m => m.SuggestPage)),
  page('decide', () => import('./pages/decide/decide').then(m => m.DecidePage)),
  page('snap', () => import('./pages/snap/snap').then(m => m.SnapPage)),
  page('roast', () => import('./pages/roast/roast').then(m => m.RoastPage)),
  page('duel', () => import('./pages/duel/duel').then(m => m.DuelPage), false),
  page('wardrobe', () => import('./pages/wardrobe/wardrobe').then(m => m.WardrobePage)),
  page('mood', () => import('./pages/mood/mood').then(m => m.MoodPage)),
  page('reminders', () => import('./pages/reminders/reminders').then(m => m.RemindersPage)),
  page('me', () => import('./pages/me/me').then(m => m.MePage)),
  page('profile', () => import('./pages/profile/profile').then(m => m.ProfilePage)),
  page('settings', () => import('./pages/settings/settings').then(m => m.SettingsPage)),
  { path: '**', redirectTo: '' },
];
