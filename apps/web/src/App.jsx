import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { PageHeader, Empty } from "./components/ui.jsx";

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
      <Route element={<Layout />}>
        <Route index element={<Soon title="Overview" />} />
        <Route path="*" element={<Soon title="Not found" />} />
      </Route>
    </Routes>
  );
}
