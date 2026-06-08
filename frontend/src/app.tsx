import { BrowserRouter, Routes, Route } from "react-router";
import { Sidebar } from "./components/sidebar";
import { useCurriculum } from "./components/use-curriculum";
import { useAppStore } from "./store/use-app-store";
import { Home } from "./pages/home";
import { Chapter } from "./pages/chapter";

export function App() {
  const { curriculum, error, loading } = useCurriculum();
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);

  if (loading) return <div className="content">Loading curriculum…</div>;
  if (error)
    return (
      <div className="content">
        Couldn’t reach the content API: {error}
        <br />
        Is the backend running on :8080?
      </div>
    );

  return (
    <BrowserRouter>
      <div className={`shell${sidebarOpen ? "" : " closed"}`}>
        <Sidebar curriculum={curriculum} />
        <main className="main-col">
          <div className="appbar">
            <button
              className="sidebar-toggle"
              onClick={toggleSidebar}
              aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
              title="Toggle sidebar"
            >
              {sidebarOpen ? "⟨" : "☰"}
            </button>
            <span className="appbar-brand">system-design</span>
          </div>
          <Routes>
            <Route path="/" element={<Home curriculum={curriculum} />} />
            <Route path="/learn/:slug" element={<Chapter />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
