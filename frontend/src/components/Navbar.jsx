import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { Search, Upload, LogOut, Menu, X, Sun, Moon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import toast from 'react-hot-toast'

const Navbar = ({ onMenuToggle, menuOpen }) => {
  const { isAuthenticated, currentUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [searchParams] = useSearchParams()
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '')
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    setSearchQuery(searchParams.get('search') || '')
  }, [searchParams])

  const handleSearch = (e) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    if (trimmed) {
      navigate(`/?search=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/')
    }
  }

  const handleClearSearch = () => {
    setSearchQuery('')
    if (location.pathname === '/') {
      navigate('/')
    }
  }

  const handleLogout = async () => {
    await logout()
    toast.success('Signed out')
    navigate('/')
  }

  const navLinks = [
    { label: 'Library', to: '/' },
    { label: 'Video Tweets', to: '/tweets' },
    { label: 'Trending', to: '/?trending=true' },
  ]

  return (
    <header className="studio-nav">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Menu + Brand */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-strong)] hover:bg-[var(--surface-sage)] transition-colors cursor-pointer"
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>

          <Link
            to="/"
            className="flex items-center gap-2 no-underline text-[var(--fg-strong)] shrink-0"
            translate="no"
          >
            <span className="w-7 h-7 rounded-[8px] bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0 shadow-sm">
              <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.4" />
                <path d="M8.2 6.8L13.5 10L8.2 13.2V6.8Z" fill="currentColor" />
              </svg>
            </span>
            <span className="text-[16px] sm:text-[17px] font-extrabold tracking-[-0.03em]">DDtube</span>
          </Link>

          <nav className="hidden xl:flex items-center gap-1 ml-4" aria-label="Primary sections">
            {navLinks.map((item) => {
              const isActive =
                item.to === '/'
                  ? location.pathname === '/' && !location.search
                  : location.pathname + location.search === item.to
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-1.5 rounded-full text-[13px] font-semibold no-underline transition-colors ${
                    isActive
                      ? 'bg-[var(--highlight)] text-[#2c221d]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg-strong)] hover:bg-[var(--surface-sage)]'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Center: Search */}
        <form
          onSubmit={handleSearch}
          className="flex-1 max-w-[400px] flex items-center min-w-0"
          role="search"
        >
          <div className="relative flex-1 min-w-0">
            <Search
              size={14}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)] pointer-events-none"
            />
            <input
              type="search"
              name="search"
              aria-label="Search videos and channels"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search food, places, animals…"
              className="input-studio !pl-8 !pr-7 !py-1.5 sm:!py-2 !rounded-full text-[13px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--fg-subtle)] hover:text-[var(--fg-strong)] cursor-pointer"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </form>

        {/* Right: Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[var(--hairline)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg-strong)] hover:bg-[var(--surface-sage)] flex items-center justify-center transition-colors cursor-pointer"
          >
            {theme === 'light' ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
          </button>

          {isAuthenticated ? (
            <>
              <Link to="/upload" className="btn-studio !py-1.5 !px-3 sm:!px-3.5 text-[12px] sm:text-[13px] no-underline">
                <Upload size={14} aria-hidden="true" />
                <span className="hidden sm:inline">Upload</span>
              </Link>

              <Link
                to={`/channel/${currentUser?.username || 'me'}`}
                aria-label="Open your channel profile"
                className="shrink-0"
              >
                <img
                  src={currentUser?.avatar || 'https://i.pravatar.cc/150?img=10'}
                  alt={currentUser?.fullName || 'User avatar'}
                  width={34}
                  height={34}
                  className="w-8 h-8 sm:w-[34px] sm:h-[34px] rounded-full object-cover border border-[var(--terracotta)]"
                />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-[var(--hairline)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg-strong)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogOut size={15} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden sm:inline-flex btn-studio-outline !py-1.5 !px-4 text-[13px] no-underline"
              >
                Sign in
              </Link>
              <Link to="/register" className="btn-studio !py-1.5 !px-3 sm:!px-4 text-[12px] sm:text-[13px] no-underline">
                <span className="sm:hidden">Join</span>
                <span className="hidden sm:inline">Open studio</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
