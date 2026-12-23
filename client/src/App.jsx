import { Route, Routes } from 'react-router-dom';
import { Sidebar } from './components/Sidebar.jsx';
import { TopBar } from './components/TopBar.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DetailPage } from './pages/DetailPage.jsx';
import { ListPage } from './pages/ListPage.jsx';
import { NewPage } from './pages/NewPage.jsx';

export function App() {
  return (
    <div className="layout">
      <Sidebar />
      <div className="content">
        <TopBar />
        <main>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/subscriptions" element={<ListPage />} />
            <Route path="/subscriptions/new" element={<NewPage />} />
            <Route path="/subscriptions/:id" element={<DetailPage />} />
            <Route path="*" element={<p className="empty">This page does not exist.</p>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
