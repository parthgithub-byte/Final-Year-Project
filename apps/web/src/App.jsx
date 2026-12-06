import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { RequireAuth } from "./auth.jsx";
import { PageHeader, Empty } from "./components/ui.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Cases from "./pages/Cases.jsx";
import CaseDetail from "./pages/CaseDetail.jsx";
import Transactions, { TransactionDetail } from "./pages/Transactions.jsx";
import Customers, { CustomerDetail } from "./pages/Customers.jsx";
import Events from "./pages/Events.jsx";
import Knowledge from "./pages/Knowledge.jsx";
import Policies, { PolicyDetail } from "./pages/Policies.jsx";
import Approvals from "./pages/Approvals.jsx";
import Rules from "./pages/Rules.jsx";
import Audit from "./pages/Audit.jsx";

// Placeholder until the real pages land.
function Soon({ title }) {
  return (
    <>
      <PageHeader eyebrow="coming up" title={title} />
      <Empty>This page is being built.</Empty>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="cases" element={<Cases />} />
        <Route path="cases/:id" element={<CaseDetail />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="transactions/:id" element={<TransactionDetail />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="events" element={<Events />} />
        <Route path="knowledge" element={<Knowledge />} />
        <Route
          path="policies"
          element={
            <RequireAuth role="investigator">
              <Policies />
            </RequireAuth>
          }
        />
        <Route path="policies/:id" element={<PolicyDetail />} />
        <Route
          path="approvals"
          element={
            <RequireAuth role="investigator">
              <Approvals />
            </RequireAuth>
          }
        />
        <Route
          path="rules"
          element={
            <RequireAuth role="investigator">
              <Rules />
            </RequireAuth>
          }
        />
        <Route
          path="audit"
          element={
            <RequireAuth role="investigator">
              <Audit />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Soon title="Not found" />} />
      </Route>
    </Routes>
  );
}
