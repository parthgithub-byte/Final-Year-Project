import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { RequireAuth } from "./auth.jsx";
import { PageHeader, Empty } from "./components/ui.jsx";
import Login from "./pages/Login.jsx";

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
        <Route index element={<Soon title="Overview" />} />
        <Route path="*" element={<Soon title="Not found" />} />
      </Route>
    </Routes>
  );
}
