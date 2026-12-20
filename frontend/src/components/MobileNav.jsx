import { NavLink } from 'react-router-dom'
import { Home, MessageSquare, TrendingUp, LayoutDashboard, LogIn } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const MobileNav = () => {
  const { isAuthenticated } = useAuth()

  const items = [
    { to: '/', icon: Home, label: 'Explore' },
    { to: '/?trending=true', icon: TrendingUp, label: 'Trending' },
    { to: '/tweets', icon: MessageSquare, label: 'Tweets' },
    isAuthenticated
      ? { to: '/dashboard', icon: LayoutDashboard, label: 'Studio' }
      : { to: '/login', icon: LogIn, label: 'Sign in' },
  ]

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 studio-nav border-t border-[var(--hairline)] border-b-0 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-14">
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold no-underline transition-colors ${
                isActive ? 'text-[var(--highlight-deep)]' : 'text-[var(--fg-muted)]'
              }`
            }
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default MobileNav
