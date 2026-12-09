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
import { StaffPage } from "../pages/Staff";
import { AccessPage } from "../pages/Access";
import { AssistantPage } from "../pages/Assistant";
import { CompareCarriersPage } from "../pages/public/CompareCarriers";
import { AboutPage } from "../pages/public/About";
import { ContactPage } from "../pages/public/Contact";
import { LegalPage } from "../pages/public/Legal";
import { QuoteRequestPage } from "../pages/public/QuoteRequest";

/** True when this Vite process was started with `npm run dev:admin` (port 5174). */
const adminSurface = import.meta.env.VITE_SURFACE === "admin" || (typeof window !== "undefined" && window.location.port === "5174");

export function AppRoutes() {
  return (
    <Routes>
      {/* Public site for customers (no app shell). On the admin port, / opens at staff sign-in. */}
      <Route index element={adminSurface ? <Navigate to="/login" replace /> : <LandingPage />} />
      <Route path="quote" element={<QuoteRequestPage />} />
      <Route path="compare" element={<CompareCarriersPage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="legal" element={<LegalPage />} />
      {/* Staff sign-in (super admins, admins, agents); lands on the dashboard */}
      <Route path="login" element={<SignInPage />} />
      <Route path="sign-in" element={<Navigate to="/login" replace />} />

      {/* Staff app: signed-in staff only; each page also needs permission to view its module. */}
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route path="dashboard" element={<RequireAuth module="dashboard"><DashboardPage /></RequireAuth>} />
        <Route path="shipments" element={<RequireAuth module="shipments"><ShipmentsPage /></RequireAuth>} />
        <Route path="shipments/new" element={<RequireAuth module="shipments"><NewShipmentPage /></RequireAuth>} />
        <Route path="shipments/:id" element={<RequireAuth module="shipments"><ShipmentDetailPage /></RequireAuth>} />
        <Route path="quotes" element={<RequireAuth module="quotes"><QuotesPage /></RequireAuth>} />
        <Route path="quotes/new" element={<RequireAuth module="quotes"><NewShipmentPage /></RequireAuth>} />
        <Route path="quotes/:id" element={<RequireAuth module="quotes"><QuoteDetailPage /></RequireAuth>} />
        <Route path="carriers" element={<RequireAuth module="carriers"><CarriersPage /></RequireAuth>} />
        <Route path="integrations" element={<RequireAuth module="integrations"><IntegrationHubPage /></RequireAuth>} />
        <Route path="tracking" element={<RequireAuth module="tracking"><ControlTowerPage /></RequireAuth>} />
        {COMING_SOON.map((n) => <Route key={n.path} path={n.path.slice(1)} element={<RequireAuth module={n.module}><ComingSoonPage /></RequireAuth>} />)}
        <Route path="assistant" element={<RequireAuth module="assistant"><AssistantPage /></RequireAuth>} />
        <Route path="analytics" element={<RequireAuth module="analytics"><AnalyticsPage /></RequireAuth>} />
        <Route path="documents" element={<RequireAuth module="documents"><DocumentsPage /></RequireAuth>} />
        <Route path="payments" element={<RequireAuth module="payments"><PaymentsPage /></RequireAuth>} />
        <Route path="settings" element={<RequireAuth module="settings"><SettingsPage /></RequireAuth>} />
        <Route path="developers" element={<RequireAuth module="developers"><DevelopersPage /></RequireAuth>} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="reports" element={<RequireAuth module="reports"><ReportsPage /></RequireAuth>} />
        <Route path="staff" element={<RequireAuth module="staff"><StaffPage /></RequireAuth>} />
        <Route path="access" element={<RequireAuth module="access"><AccessPage /></RequireAuth>} />
        <Route path="system" element={<Navigate to="/developers?tab=architecture" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
