import { useState } from 'react';
import { AuthModal } from './components/AuthModal.tsx';
import type { AppPage } from './components/TopNav.tsx';
import { setAuthToken } from './lib/api.ts';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { AIAssistantPage } from './pages/AIAssistantPage.tsx';
import { CitizenDashboard } from './pages/CitizenDashboard.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { OfficialDashboard } from './pages/OfficialDashboard.tsx';
import { ReportComplaintPage } from './pages/ReportComplaintPage.tsx';
import { TrackComplaintPage } from './pages/TrackComplaintPage.tsx';
import type { UserProfile } from './types/civic.ts';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [currentPage, setCurrentPage] = useState<AppPage>('landing');
  const [trackCode, setTrackCode] = useState<string>('CC-2026-1002');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  const openAuth = (tab: 'login' | 'register' = 'login') => {
    setAuthTab(tab);
    setAuthModalOpen(true);
  };

  const handleTrackCode = (code: string) => {
    setTrackCode(code);
    setCurrentPage('track');
  };

  const handleAuthSuccess = (signedInUser: UserProfile) => {
    setUser(signedInUser);
    if (currentPage === 'landing') {
      if (signedInUser.role === 'admin') {
        setCurrentPage('admin');
      } else if (signedInUser.role === 'official') {
        setCurrentPage('official');
      } else {
        setCurrentPage('citizen');
      }
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setCurrentPage('landing');
  };

  return (
    <>
      {currentPage === 'landing' && (
        <LandingPage
          user={user}
          onNavigate={setCurrentPage}
          onTrackCode={handleTrackCode}
          onOpenAuth={openAuth}
        />
      )}

      {currentPage === 'citizen' && (
        <CitizenDashboard
          user={user}
          onNavigate={setCurrentPage}
          onTrackCode={handleTrackCode}
          onOpenAuth={() => openAuth('login')}
          onLogout={handleLogout}
        />
      )}

      {currentPage === 'report' && (
        <ReportComplaintPage
          user={user}
          onNavigate={setCurrentPage}
          onComplaintCreated={(code) => handleTrackCode(code)}
          onOpenAuth={() => openAuth('login')}
          onLogout={handleLogout}
        />
      )}

      {currentPage === 'track' && (
        <TrackComplaintPage
          user={user}
          initialCode={trackCode}
          onNavigate={setCurrentPage}
          onOpenAuth={() => openAuth('login')}
          onLogout={handleLogout}
        />
      )}

      {currentPage === 'official' && (
        <OfficialDashboard
          user={user}
          onNavigate={setCurrentPage}
          onOpenAuth={() => openAuth('login')}
          onLogout={handleLogout}
        />
      )}

      {currentPage === 'admin' && (
        <AdminDashboard
          user={user}
          onNavigate={setCurrentPage}
          onTrackCode={handleTrackCode}
          onOpenAuth={() => openAuth('login')}
          onLogout={handleLogout}
        />
      )}

      {currentPage === 'assistant' && (
        <AIAssistantPage
          user={user}
          onNavigate={setCurrentPage}
          onOpenAuth={() => openAuth('login')}
          onLogout={handleLogout}
        />
      )}

      <AuthModal
        open={authModalOpen}
        initialTab={authTab}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </>
  );
}
