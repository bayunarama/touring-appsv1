import type { IMenu } from '@/types/menu';

const tab = (
  id: string,
  display: string,
  name: string,
  path: string,
  icon: string,
  description: string,
): IMenu => ({
  id,
  idParent: '',
  display,
  name,
  path,
  show: true,
  search: true,
  enabled: true,
  group: 'application',
  type: 'menu',
  icon,
  seo: { title: display, description },
  additional: {
    container: 'full',
    iconType: 'phosphor',
    iconStyle: 'regular',
    iconStyleActive: 'fill',
    mainPage: path === '/',
    redirectToEnabled: false,
    redirectTo: '',
  },
  privileges: null,
});

/** Bottom tab bar (DESIGN.md §5: Home · Grup · Jelajahi · Riwayat · Profil). */
export const APP_MENU: IMenu[] = [
  tab('hm4k2a', 'Home', 'home', '/', 'house', 'Mulai ride, buat atau gabung room.'),
  tab('gr7p1x', 'Grup', 'groups', '/groups', 'users-three', 'Room, undangan, dan grup komunitas.'),
  tab('ex3n8q', 'Jelajahi', 'explore', '/explore', 'compass', 'Temukan rute dan ride komunitas.'),
  tab('hs9c5d', 'Riwayat', 'history', '/history', 'clock-counter-clockwise', 'Riwayat ride pribadi dan grup.'),
  tab('pf2v6m', 'Profil', 'profile', '/profile', 'user-circle', 'Profil rider, motor, dan pengaturan.'),
];
