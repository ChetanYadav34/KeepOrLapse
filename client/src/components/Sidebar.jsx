import { Archive, CircleCheck, CircleX, Clock, CreditCard, LayoutDashboard } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { VIEWS } from '../utils/views.js';

const VIEW_ICONS = { 'needs-decision': Clock, keep: CircleCheck, cancel: CircleX, ended: Archive };

function NavItem({ to, icon: Icon, label, active }) {
  return (
    <Link to={to} className="nav-item" aria-current={active ? 'page' : undefined}>
      <Icon size={17} aria-hidden="true" />
      {label}
    </Link>
  );
}

export function Sidebar() {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const isList = pathname === '/subscriptions';
  const view = searchParams.get('view');

  return (
    <aside className="sidebar">
      <Link to="/" className="brand">
        <span className="brand-mark" aria-hidden="true">
          K
        </span>
        KeepOrLapse
      </Link>

      <nav aria-label="Main">
        <h2>Menu</h2>
        <NavItem to="/" icon={LayoutDashboard} label="Dashboard" active={pathname === '/'} />
        <NavItem to="/subscriptions" icon={CreditCard} label="Subscriptions" active={isList && !view} />

        <h2>Decisions</h2>
        {VIEWS.map(({ id, title }) => (
          <NavItem
            key={id}
            to={`/subscriptions?view=${id}`}
            icon={VIEW_ICONS[id]}
            label={title}
            active={isList && view === id}
          />
        ))}
      </nav>
    </aside>
  );
}
