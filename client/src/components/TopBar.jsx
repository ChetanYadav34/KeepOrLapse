import { Plus, Search } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

export function TopBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const currentSearch = searchParams.get('search') ?? '';

  const handleSubmit = (event) => {
    event.preventDefault();
    const search = new FormData(event.target).get('search').trim();

    // On the list page, search inside the view that is open. Elsewhere, search everything active.
    const next = new URLSearchParams(pathname === '/subscriptions' ? searchParams : undefined);
    if (search) next.set('search', search);
    else next.delete('search');
    navigate(`/subscriptions?${next}`);
  };

  return (
    <header className="topbar">
      <form className="search" role="search" onSubmit={handleSubmit}>
        {/* The key resets the box when the search in the URL changes. */}
        <input
          key={currentSearch}
          type="search"
          name="search"
          defaultValue={currentSearch}
          aria-label="Search by tool or owner"
          placeholder="Search by tool or owner"
        />
        <button aria-label="Search">
          <Search size={18} aria-hidden="true" />
        </button>
      </form>
      <Link to="/subscriptions/new" className="button button-primary">
        <Plus size={17} aria-hidden="true" />
        Add subscription
      </Link>
    </header>
  );
}
