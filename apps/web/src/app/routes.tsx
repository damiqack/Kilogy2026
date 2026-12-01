import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../layouts/AppLayout";
import { AnalyticsPage } from "../pages/Analytics";
import { CarriersPage } from "../pages/Carriers";
import { ComingSoonPage } from "../pages/ComingSoon";
import { ControlTowerPage } from "../pages/ControlTower";
import { DashboardPage } from "../pages/Dashboard";
import { DevelopersPage } from "../pages/Developers";
import { DocumentsPage } from "../pages/Documents";
import { LandingPage } from "../pages/landing/Landing";
import { NewShipmentPage } from "../pages/NewShipment";
import { NotFoundPage } from "../pages/NotFound";
import { PaymentsPage } from "../pages/Payments";
import { QuoteDetailPage } from "../pages/QuoteDetail";
import { QuotesPage } from "../pages/Quotes";
import { SettingsPage } from "../pages/Settings";
import { ShipmentDetailPage } from "../pages/ShipmentDetail";
import { ShipmentsPage } from "../pages/Shipments";
import { COMING_SOON } from "../config/navigation";
import { RequireAuth } from "../data/auth";
import { ProfilePage } from "../pages/Profile";
import { ReportsPage } from "../pages/Reports";
import { IntegrationHubPage } from "../pages/IntegrationHub";
import { SignInPage } from "../pages/SignIn";
import { AboutPage } from "../pages/public/About";
import { ContactPage } from "../pages/public/Contact";
import { LegalPage } from "../pages/public/Legal";
import { QuoteRequestPage } from "../pages/public/QuoteRequest";

export function AppRoutes() {
  return (
    <Routes>
      {/* Public site for customers (no app shell). It links to /quote, never into the admin app. */}
      <Route index element={<LandingPage />} />
      <Route path="quote" element={<QuoteRequestPage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="legal" element={<LegalPage />} />
      {/* Administrator sign-in; lands on the dashboard */}
      <Route path="login" element={<SignInPage />} />
      <Route path="sign-in" element={<Navigate to="/login" replace />} />

      {/* Admin app: every page below needs an administrator sign-in. The public site never links here. */}
      <Route element={<RequireAuth roles={["admin"]}><AppLayout /></RequireAuth>}>
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="shipments" element={<ShipmentsPage />} />
        <Route path="shipments/new" element={<NewShipmentPage />} />
        <Route path="shipments/:id" element={<ShipmentDetailPage />} />
        <Route path="quotes" element={<QuotesPage />} />
        <Route path="quotes/new" element={<NewShipmentPage />} />
        <Route path="quotes/:id" element={<QuoteDetailPage />} />
        <Route path="carriers" element={<CarriersPage />} />
        <Route path="integrations" element={<IntegrationHubPage />} />
        <Route path="tracking" element={<ControlTowerPage />} />
        {COMING_SOON.map((n) => <Route key={n.path} path={n.path.slice(1)} element={<ComingSoonPage />} />)}
        <Route path="assistant" element={<ComingSoonPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="developers" element={<DevelopersPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="system" element={<Navigate to="/developers?tab=architecture" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
