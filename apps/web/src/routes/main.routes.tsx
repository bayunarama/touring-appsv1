import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

import AppLayout from '@/components/layouts/AppLayout';

const HomePage = lazy(() => import('@/pages/home/HomePage'));
const GroupsPage = lazy(() => import('@/pages/groups/GroupsPage'));
const ExplorePage = lazy(() => import('@/pages/explore/ExplorePage'));
const HistoryPage = lazy(() => import('@/pages/history/HistoryPage'));
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage'));
const NotFoundPage = lazy(() => import('@/pages/not-found/NotFoundPage'));

export const mainRoutes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'groups', element: <GroupsPage /> },
      { path: 'explore', element: <ExplorePage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
