import { useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import './styles/theme.css';
import { AuthContext, useAuth, useAuthProvider } from './hooks/useAuth';
import { DataContext, useData, useDataProvider } from './hooks/useData';
import type { RecruitRole } from './types';
import LoginPage from './pages/LoginPage';
import PendingPage from './pages/PendingPage';
import HomePage from './pages/HomePage';
import HrPage from './pages/HrPage';
import MapalPage from './pages/MapalPage';
import TestsPage from './pages/TestsPage';
import InterviewsPage from './pages/InterviewsPage';
import SchedulePage from './pages/SchedulePage';
import ReferencesPage from './pages/ReferencesPage';
import SummaryPage from './pages/SummaryPage';
import AdminPage from './pages/AdminPage';
import CandidatesPage from './pages/CandidatesPage';
import ProfilePage from './pages/ProfilePage';
import StagesEditorPage from './pages/StagesEditorPage';
import CustomStagePage from './pages/CustomStagePage';
import { buildPipeline } from './lib/stages';

const ROLE_LABELS: Record<RecruitRole, string> = { admin: 'מנהל', interviewer: 'מראיין', viewer: 'צופה' };

function Layout({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const { tender, customStages } = useData();
  const nav = useNavigate();
  const loc = useLocation();
  const role = profile!.role;
  const [menuOpen, setMenuOpen] = useState(false);
  const pipeline = buildPipeline(customStages, tender?.disabled_stages ?? [], tender?.stage_labels);
  // מסכים גלובליים (בית/ניהול/פרופיל) — לא שייכים לגיוס, ולכן ללא טאבי מודולים
  const globalScreens = ['/recruit/home', '/recruit/admin', '/recruit/profile'];
  const isGlobal = globalScreens.includes(loc.pathname);
  // "בית" הוסר — הלוגו הוא הבית (רשימת הגיוסים). טאבי השלבים רק בתוך גיוס.
  const tabs = isGlobal ? [] : [
    { path: '/recruit/candidates', label: '👤 מועמדים וקו"ח', roles: ['admin'] as RecruitRole[] },
    ...pipeline.map(p => ({ path: p.path, label: p.label, roles: p.roles })),
    { path: '/recruit/stages', label: '🧱 עורך שלבים', roles: ['admin'] as RecruitRole[] },
  ].filter(t => t.roles.includes(role));
  const inTender = !isGlobal && !!tender;
  return (
    <div className="appShell">
      <header className="topbar">
        <button className="backToLiba" onClick={() => nav('/')} title="חזרה לליבה">⬅ לליבה</button>
        <div className="brand" onClick={() => nav('/recruit/home')} title="בית — רשימת הגיוסים" role="button">
          <img src="/icon.svg" alt="" className="brandLogo" />
          {inTender ? (
            <span className="tenderChip">📋 {tender!.role_title || tender!.title}</span>
          ) : (
            <div className="brandText"><span className="brandName">SmartItur</span><small>גיוס חכם</small></div>
          )}
        </div>
        <nav className="navTabs">
          {tabs.map(t => (
            <button key={t.path} className={`navTab ${loc.pathname === t.path ? 'active' : ''}`} onClick={() => nav(t.path)}>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="userMenu">
          <button className="userBtn" onClick={() => setMenuOpen(o => !o)}>
            <span className="userName">{profile!.full_name || profile!.email}</span>
            <span className="roleChip">{ROLE_LABELS[role]}</span>
            <span className="userCaret">▾</span>
          </button>
          {menuOpen && (
            <>
              <div className="menuOverlay" onClick={() => setMenuOpen(false)} />
              <div className="userDropdown">
                <button onClick={() => { setMenuOpen(false); nav('/recruit/profile'); }}>👤 הפרופיל שלי</button>
                {role === 'admin' && (
                  <button onClick={() => { setMenuOpen(false); nav('/recruit/admin'); }}>⚙️ ניהול המערכת</button>
                )}
                <button onClick={() => { setMenuOpen(false); signOut(); }}>🚪 יציאה</button>
              </div>
            </>
          )}
        </div>
      </header>
      <main className="pageBody">{children}</main>
    </div>
  );
}

function Guarded({ roles, children }: { roles: RecruitRole[]; children: React.ReactNode }) {
  const { session, profile, loading } = useAuth();
  if (loading) return <div className="loadingWrap">טוען...</div>;
  if (!session) return <Navigate to="/recruit/login" replace />;
  if (!profile || profile.status !== 'active') return <PendingPage />;
  if (!roles.includes(profile.role)) {
    const home = profile.role === 'interviewer' ? '/recruit/interviews' : '/recruit/mapal';
    return <Navigate to={home} replace />;
  }
  return <Layout>{children}</Layout>;
}

function InnerApp() {
  const data = useDataProvider();
  return (
    <DataContext.Provider value={data}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="home" element={<Guarded roles={['admin', 'viewer']}><HomePage /></Guarded>} />
        <Route path="hr" element={<Guarded roles={['admin', 'viewer']}><HrPage /></Guarded>} />
        <Route path="mapal" element={<Guarded roles={['admin', 'viewer']}><MapalPage /></Guarded>} />
        <Route path="tests" element={<Guarded roles={['admin', 'viewer']}><TestsPage /></Guarded>} />
        <Route path="interviews" element={<Guarded roles={['admin', 'interviewer', 'viewer']}><InterviewsPage /></Guarded>} />
        <Route path="interviews/schedule" element={<Guarded roles={['admin', 'interviewer', 'viewer']}><SchedulePage /></Guarded>} />
        <Route path="references" element={<Guarded roles={['admin', 'viewer']}><ReferencesPage /></Guarded>} />
        <Route path="candidates" element={<Guarded roles={['admin']}><CandidatesPage /></Guarded>} />
        <Route path="stages" element={<Guarded roles={['admin']}><StagesEditorPage /></Guarded>} />
        <Route path="stage/:id" element={<Guarded roles={['admin', 'interviewer', 'viewer']}><CustomStagePage /></Guarded>} />
        <Route path="summary" element={<Guarded roles={['admin', 'viewer']}><SummaryPage /></Guarded>} />
        <Route path="profile" element={<Guarded roles={['admin', 'interviewer', 'viewer']}><ProfilePage /></Guarded>} />
        <Route path="admin" element={<Guarded roles={['admin']}><AdminPage /></Guarded>} />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </DataContext.Provider>
  );
}

function HomeRedirect() {
  const { session, profile, loading } = useAuth();
  if (loading) return <div className="loadingWrap">טוען...</div>;
  if (!session) return <Navigate to="/recruit/login" replace />;
  if (!profile || profile.status !== 'active') return <PendingPage />;
  return <Navigate to={profile.role === 'interviewer' ? '/recruit/interviews' : '/recruit/home'} replace />;
}

export default function RecruitApp() {
  const auth = useAuthProvider();
  return (
    <AuthContext.Provider value={auth}>
      <InnerApp />
    </AuthContext.Provider>
  );
}
