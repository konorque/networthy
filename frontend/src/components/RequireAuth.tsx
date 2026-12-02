import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.ts';
import { Navigate, Outlet, Link, NavLink, useLocation } from 'react-router';
import { motion, type Transition } from 'motion/react';
import { SOFT_SPRING } from '../lib/motion.ts';
import { useState, type ReactNode } from 'react';

const NAV_PATHS = ['/', '/accounts', '/categories', '/transactions'];
// Reverse of the appear spring: small swell, then shrink to zero.
// Keyframes instead of a spring: a spring to 0 would overshoot into negative scale.
const PILL_SHRINK: Transition = {
  duration: 0.3,
  times: [0, 0.3, 1],
  ease: ['easeOut', 'easeIn'],
};

// Hover changes only the text color. A hover background would show up as a pale
// "ghost" box under the cursor while the pill is still sliding between links.
function navLinkClass({ isActive }: { isActive: boolean }) {
  return `relative rounded-lg px-3 py-1.5 font-medium transition-[color] ${
    isActive ? 'text-ink' : 'text-muted hover:text-ink'
  }`;
}

function NavItem({
  to,
  end,
  appear,
  shrink,
  children,
}: {
  to: string;
  end?: boolean;
  appear: boolean;
  shrink: boolean;
  children: ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={navLinkClass}
      // Jump to the top BEFORE the route changes. Motion measures the pill in page
      // coordinates; if the page scrolled during the switch, the pill would fly in
      // from below. A new page should open at the top anyway.
      onClick={() => window.scrollTo(0, 0)}
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="nav-pill"
              initial={appear ? { scale: 0 } : false}
              animate={{ scale: 1 }}
              className="absolute inset-0 rounded-lg bg-accent-soft"
              transition={SOFT_SPRING}
            />
          )}
          {shrink && (
            <motion.span
              initial={{ scale: 1 }}
              animate={{ scale: [1, 1.1, 0] }}
              className="absolute inset-0 rounded-lg bg-accent-soft"
              transition={PILL_SHRINK}
            />
          )}
          <span className="relative z-10">{children}</span>
        </>
      )}
    </NavLink>
  );
}

export function RequireAuth() {
  const { pathname } = useLocation();
  const onNavPage = NAV_PATHS.includes(pathname);
  const [visit, setVisit] = useState({
    path: pathname,
    prevPath: pathname,
    lastNavPath: onNavPage ? pathname : null,
  });

  // Path changed: remember where we came from.
  // setState during render makes React re-render right away with the new values.
  if (visit.path !== pathname) {
    setVisit({
      path: pathname,
      prevPath: visit.path,
      lastNavPath: NAV_PATHS.includes(visit.path)
        ? visit.path
        : visit.lastNavPath,
    });
  }

  // Came to a nav page from a page without the pill (e.g. /profile)
  const pillAppear = !NAV_PATHS.includes(visit.prevPath);
  // Left the nav pages: the last active link plays the shrink animation
  const shrinkPath = onNavPage ? null : visit.lastNavPath;

  const { data, isPending, error } = useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ email: string }>('/auth/me'),
    retry: false,
  });

  if (isPending) return <p>Loading...</p>;
  if (error) return <Navigate to="/login" replace />;

  return (
    <>
      <header className="sticky top-0 border-b border-line bg-surface">
        <div className="flex h-16 items-center justify-between px-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-semibold text-muted"
          >
            <span className="size-2.5 rounded-full bg-accent" />
            Networthy
          </Link>
          <nav className="flex gap-1 text-sm">
            <NavItem to="/" end appear={pillAppear} shrink={shrinkPath === '/'}>
              Overview
            </NavItem>
            <NavItem
              to="/accounts"
              end
              appear={pillAppear}
              shrink={shrinkPath === '/accounts'}
            >
              Accounts
            </NavItem>
            <NavItem
              to="/categories"
              appear={pillAppear}
              shrink={shrinkPath === '/categories'}
            >
              Categories
            </NavItem>
            <NavItem
              to="/transactions"
              appear={pillAppear}
              shrink={shrinkPath === '/transactions'}
            >
              Transactions
            </NavItem>
          </nav>
          <Link
            to="/profile"
            className="flex size-9 items-center justify-center rounded-full bg-accent-soft font-semibold"
          >
            {data.email.charAt(0).toUpperCase()}
          </Link>
        </div>
      </header>
      <div className="p-8">
        <Outlet />
      </div>
    </>
  );
}
