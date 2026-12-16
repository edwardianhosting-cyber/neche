import { ChefHat, LayoutDashboard, CreditCard, PackageCheck, User } from 'lucide-react';
import { ChefPortal } from './pages/Overview';
import type { PortalConfig } from '../types';

export const chefPortal: PortalConfig = {
  key: 'chef',
  name: 'Chef',
  description: 'Kitchen tickets, preparation progress and order handoff.',
  overview: ChefPortal,
  navigation: [
    { label: 'Kitchen overview', path: '', page: 'dashboard', icon: LayoutDashboard },
    { label: 'Kitchen display', path: 'kitchen', page: 'kitchen', icon: ChefHat },
    { label: 'Ready for dispatch', path: 'ready', page: 'ready', icon: PackageCheck },
    { label: 'Point of sale', path: 'pos', page: 'pos', icon: CreditCard },
    { label: 'Profile', path: 'profile', page: 'profile', icon: User },
  ],
};
