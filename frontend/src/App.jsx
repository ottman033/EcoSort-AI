import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AppLayout from "./components/layout/AppLayout";
import { Loading } from "./components/common/UI";
import LandingPage from "./pages/LandingPage";
import { LoginPage, PrivacyPolicyPage, RegisterPage } from "./pages/AuthPages";
import DashboardPage from "./pages/DashboardPage";
import ScannerPage from "./pages/ScannerPage";
import { ScanDetailPage, ScanHistoryPage } from "./pages/ScanDetailAndHistoryPages";
import AssistantPage from "./pages/AssistantPage";
import { PickupDetailPage, PickupsPage } from "./pages/PickupsPages";
import { NewReportPage, ReportsMapPage } from "./pages/ReportsPages";
import MarketplacePage from "./pages/MarketplacePage";
import { CentersLocatorPage, RecyclingGuidePage } from "./pages/KnowledgePages";
import { AnalyticsPage, ChallengesPage } from "./pages/AnalyticsAndChallengesPages";
import { AdminDashboardPage, MunicipalOpsPage, ProfilePage } from "./pages/ProfileAndAdminPages";

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8"><Loading /></div>;
  return user ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { user, isAdmin, loading } = useAuth();
  if (loading) return <div className="p-8"><Loading /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return isAdmin ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route element={<PrivateRoute><AppLayout /></PrivateRoute>}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/scanner" element={<ScannerPage />} />
              <Route path="/scans/:id" element={<ScanDetailPage />} />
              <Route path="/history" element={<ScanHistoryPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/pickups" element={<PickupsPage />} />
              <Route path="/pickups/:id" element={<PickupDetailPage />} />
              <Route path="/reports" element={<ReportsMapPage />} />
              <Route path="/reports/new" element={<NewReportPage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/guide" element={<RecyclingGuidePage />} />
              <Route path="/centers" element={<CentersLocatorPage />} />
              <Route path="/challenges" element={<ChallengesPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/municipal" element={<AdminRoute><MunicipalOpsPage /></AdminRoute>} />
              <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
