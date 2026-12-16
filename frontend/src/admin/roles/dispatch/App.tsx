import { LayoutDashboard, PackageCheck, Bike, History, CircleDollarSign, Bell, UserRound } from 'lucide-react';
import { DispatchPortal } from './pages/Overview';
import type { PortalConfig } from '../types';

export const dispatchPortal: PortalConfig = {
  key: 'dispatch',
  name: 'Dispatch',
  description: 'Your rider shift, assigned deliveries, route details and earnings.',
  overview: DispatchPortal,
  navigation: [
    { label: 'Rider dashboard', path: '', page: 'dashboard', icon: LayoutDashboard },
    { label: 'Ready orders', path: 'ready-orders', page: 'orders', icon: PackageCheck },
    { label: 'My deliveries', path: 'my-deliveries', page: 'my-deliveries', icon: Bike },
    { label: 'Delivery history', path: 'history', page: 'history', icon: History },
    { label: 'Earnings', path: 'earnings', page: 'earnings', icon: CircleDollarSign },
    { label: 'Notifications', path: 'notifications', page: 'notifications', icon: Bell },
    { label: 'Profile / settings', path: 'profile', page: 'profile', icon: UserRound },
  ],
};
