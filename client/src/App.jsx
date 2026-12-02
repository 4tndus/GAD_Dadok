import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';

// Page Imports
import LoginPage from './pages/Login/LoginPage';
import KakaoCallback from './pages/Login/KakaoCallback';
import GoogleCallback from './pages/Login/GoogleCallback';
import MainPage from './pages/Main/MainPage';
import MeetPage from './pages/meet/MeetPage';

// 💡 [수정] 팀원이 잘못 적은 대소문자 경로(SignUp -> signUp)를 실제 폴더명과 똑같이 고쳤습니다!
import TermsAgreementPage from './pages/signUp/TermsAgreement/TermsAgreementPage';
import ProfileSettingsPage from './pages/signUp/ProfileSettings/ProfileSettingsPage';
import QuestionListPage from './pages/QuestionList/QuestionListPage';

// OnBoarding Pages
import RoleSelectPage from './pages/OnBoarding/RoleSelect/RoleSelectPage';
import BookSelectPage from './pages/OnBoarding/BookSelect/BookSelectPage';
import CreateGroupPage from './pages/OnBoarding/CreateGroup/CreateGroupPage';
import CreateGroupCodePage from './pages/OnBoarding/CreateGroup/CreateGroupCodePage';
import JoinGroupPage from './pages/OnBoarding/JoinGroup/JoinGroupPage';
import JoinGroupConfirmPage from './pages/OnBoarding/JoinGroup/JoinGroupConfirmPage';

// Review Pages
import ReviewPage from './pages/review/ReviewPage';
import ReviewDetailPage from './pages/review/ReviewDetailPage';

// Not Found Page
import NotFoundPage from './pages/NotFound/NotFoundPage';
import ForbiddenPage from './pages/Forbidden/ForbiddenPage';
import ServerErrorPage from './pages/Error/ServerErrorPage';
import ServiceUnavailablePage from './pages/Error/ServiceUnavailablePage';
import OfflinePage from './pages/Error/OfflinePage';

function App() {
  const [isOffline, setIsOffline] = React.useState(!navigator.onLine);

  React.useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      {isOffline ? (
        <OfflinePage />
      ) : (
        <Routes>
          {/* Auth & Basic Pages */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/oauth/callback/kakao" element={<KakaoCallback />} />
          <Route path="/oauth/callback/google" element={<GoogleCallback />} />

          {/* Protected Internal Routes */}
          <Route path="/main" element={<ProtectedRoute><MainPage /></ProtectedRoute>} />
          <Route path="/terms" element={<ProtectedRoute><TermsAgreementPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfileSettingsPage /></ProtectedRoute>} />

          {/* Meeting & Questions */}
          <Route path="/meet" element={<ProtectedRoute><MeetPage /></ProtectedRoute>} />
          <Route path="/questions" element={<ProtectedRoute><QuestionListPage /></ProtectedRoute>} />

          {/* OnBoarding Flow */}
          <Route path="/onboarding/role-select" element={<ProtectedRoute><RoleSelectPage /></ProtectedRoute>} />

          {/* 💡 주소창에 /onboarding/book 치고 들어오실 수 있게 장부에 완벽하게 맞춰두었습니다! */}
          <Route path="/onboarding/book-select" element={<ProtectedRoute><BookSelectPage /></ProtectedRoute>} />

          <Route path="/onboarding/create-group" element={<ProtectedRoute><CreateGroupPage /></ProtectedRoute>} />
          <Route path="/onboarding/create-group/code" element={<ProtectedRoute><CreateGroupCodePage /></ProtectedRoute>} />
          <Route path="/onboarding/join-group" element={<ProtectedRoute><JoinGroupPage /></ProtectedRoute>} />
          <Route path="/onboarding/join-group/confirm" element={<ProtectedRoute><JoinGroupConfirmPage /></ProtectedRoute>} />

          {/* Review & Records */}
          <Route path="/review" element={<ProtectedRoute><ReviewPage /></ProtectedRoute>} />
          <Route path="/review/detail/:meetingId" element={<ProtectedRoute><ReviewDetailPage /></ProtectedRoute>} />

          {/* Errors */}
          <Route path="/forbidden" element={<ForbiddenPage />} />
          <Route path="/error" element={<ServerErrorPage />} />
          <Route path="/maintenance" element={<ServiceUnavailablePage />} />
          <Route path="/offline" element={<OfflinePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      )}
    </Router>
  );
}

export default App;