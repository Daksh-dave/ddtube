import { NavLink } from 'react-router-dom'
import {
  Home,
  TrendingUp,
  Heart,
  History,
  ListVideo,
  MessageSquare,
  LayoutDashboard,
  Upload,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const Sidebar = ({ collapsed, onCollapse, onNavigate }) => {
  const { isAuthenticated } = useAuth()

  const publicLinks = [
    { to: '/', icon: Home, label: 'Explore', end: true },
    { to: '/?trending=true', icon: TrendingUp, label: 'Trending', end: false },
    { to: '/tweets', icon: MessageSquare, label: 'Video Tweets', end: false },
  ]

  const authLinks = [
    { to: '/history', icon: History, label: 'History' },
    { to: '/liked', icon: Heart, label: 'Liked Videos' },
    { to: '/playlists', icon: ListVideo, label: 'Playlists' },
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/upload', icon: Upload, label: 'Upload Video' },
  ]

  return (
    <aside
      className="flex flex-col border-r border-[var(--hairline)] bg-[var(--surface)] sticky top-14 sm:top-16 h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] overflow-y-auto overflow-x-hidden transition-[width] duration-300 shrink-0"
      style={{ width: collapsed ? '68px' : '220px' }}
      aria-label="Sidebar navigation"
    >
      <div className="p-3 flex flex-col flex-1">
        <button
          type="button"
          onClick={onCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="self-end mb-4 w-7 h-7 rounded-lg border border-[var(--hairline)] bg-[var(--field)] text-[var(--fg-muted)] hover:text-[var(--fg)] flex items-center justify-center transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronRight size={14} aria-hidden="true" /> : <ChevronLeft size={14} aria-hidden="true" />}
        </button>

        <nav className="flex flex-col gap-1">
          {publicLinks.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `sidebar-item ${isActive && (to !== '/?trending=true' || window.location.search.includes('trending=true')) ? 'active' : ''}`
              }
              style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
            >
              <Icon size={17} className="shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}

          {isAuthenticated && (
            <>
              <div className="h-px bg-[var(--hairline)] my-3 mx-2" />
              {!collapsed && (
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--fg-subtle)] px-3.5 pb-1.5">
                  Library
                </span>
              )}
              {authLinks.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onNavigate}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
                  style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
                >
                  <Icon size={17} className="shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
            </>
          )}
        </nav>

        {!collapsed && (
          <div className="mt-auto pt-4 px-3 border-t border-[var(--hairline)] text-[11px] text-[var(--fg-subtle)] leading-relaxed">
            <p className="font-semibold text-[var(--fg-muted)]" translate="no">
              DDtube Studio
            </p>
            <p className="mt-0.5">Watch. Create. Share in motion.</p>
          </div>
        )}
      </div>
    </aside>
  )
}

export default Sidebar
