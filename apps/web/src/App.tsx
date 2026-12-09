import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell, ScreenShell } from './components/Shell';
import { IconSprite } from './components/IconSprite';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import SplashPage from './pages/SplashPage';
import OnboardingPage from './pages/OnboardingPage';
import PermissionsPage from './pages/PermissionsPage';
import HomePage from './pages/HomePage';
import GroupsPage from './pages/GroupsPage';
import ExplorePage from './pages/ExplorePage';
import HistoryPage from './pages/HistoryPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import CreateRoomPage from './pages/CreateRoomPage';
import JoinRoomPage from './pages/JoinRoomPage';
import LobbyPage from './pages/LobbyPage';
import MapPage from './pages/MapPage';
import SummaryPage from './pages/SummaryPage';

function Loading() {
  return <div className="rm-loading">Memuat RideMate…</div>;
}

function RequireAuth() {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!session) return <Navigate to="/welcome" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function TabLayout() {
  const active = useLocation().pathname;
  return (
    <AppShell active={active}>
      <Outlet />
    </AppShell>
  );
}

export default function App() {
  return (
    <>
      <IconSprite />
      <Routes>
        <Route path="/welcome" element={<SplashPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route element={<RequireAuth />}>
          <Route path="onboarding" element={<OnboardingPage />} />
          <Route
            path="permissions"
            element={
              <ScreenShell>
                <PermissionsPage />
              </ScreenShell>
            }
          />
          <Route element={<TabLayout />}>
            <Route index element={<HomePage />} />
            <Route path="groups" element={<GroupsPage />} />
            <Route path="explore" element={<ExplorePage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          <Route
            path="create"
            element={
              <ScreenShell>
                <CreateRoomPage />
              </ScreenShell>
            }
          />
          <Route
            path="join"
            element={
              <ScreenShell>
                <JoinRoomPage />
              </ScreenShell>
            }
          />
          <Route
            path="lobby/:roomId"
            element={
              <ScreenShell>
                <LobbyPage />
              </ScreenShell>
            }
          />
          <Route
            path="map/:roomId"
            element={
              <ScreenShell>
                <MapPage />
              </ScreenShell>
            }
          />
          <Route
            path="summary/:rideId"
            element={
              <ScreenShell>
                <SummaryPage />
              </ScreenShell>
            }
          />
          <Route
            path="settings"
            element={
              <ScreenShell>
                <SettingsPage />
              </ScreenShell>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
