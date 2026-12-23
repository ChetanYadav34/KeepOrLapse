import { Link, Route, Routes } from 'react-router-dom';
import { DetailPage } from './pages/DetailPage.jsx';
import { ListPage } from './pages/ListPage.jsx';
import { NewPage } from './pages/NewPage.jsx';

export function App() {
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand">
            KeepOrLapse
          </Link>
          <Link to="/subscriptions/new" className="button">
            Add subscription
          </Link>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<ListPage />} />
          <Route path="/subscriptions/new" element={<NewPage />} />
          <Route path="/subscriptions/:id" element={<DetailPage />} />
          <Route path="*" element={<p className="empty">This page does not exist.</p>} />
        </Routes>
      </main>
    </>
  );
}
