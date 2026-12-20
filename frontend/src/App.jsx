import { useState, useCallback } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { PlaybackProvider } from './context/PlaybackContext'
import ProtectedRoute from './components/ProtectedRoute'
import LoadingScreen from './components/LoadingScreen'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import MobileNav from './components/MobileNav'

import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import VideoPlayer from './pages/VideoPlayer'
import ChannelProfile from './pages/ChannelProfile'
import Tweets from './pages/Tweets'
import Playlists from './pages/Playlists'
import Dashboard from './pages/Dashboard'
import LikedVideos from './pages/LikedVideos'
import WatchHistory from './pages/WatchHistory'
import UploadVideo from './pages/UploadVideo'

const FULL_PAGE_ROUTES = ['/login', '/register']

const AppLayout = () => {
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const isFullPage = FULL_PAGE_ROUTES.includes(location.pathname)

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] btn-studio"
      >
        Skip to main content
      </a>

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--surface)',
            color: 'var(--fg)',
            border: '1px solid var(--hairline-strong)',
            borderRadius: '12px',
            fontSize: '13px',
          },
        }}
      />

      <Navbar
        onMenuToggle={() => setMobileMenuOpen((o) => !o)}
        menuOpen={mobileMenuOpen}
      />

      {isFullPage ? (
        <main id="main-content" className="flex-1">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Routes>
        </main>
      ) : (
        <div className="flex flex-1 min-w-0">
          {/* Desktop Sidebar */}
          <div className="hidden lg:block shrink-0">
            <Sidebar
              collapsed={sidebarCollapsed}
              onCollapse={() => setSidebarCollapsed((c) => !c)}
            />
          </div>

          {/* Mobile Drawer Sidebar */}
          {mobileMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
                onClick={() => setMobileMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="fixed left-0 top-14 z-50 h-[calc(100vh-3.5rem)] lg:hidden overscroll-contain">
                <Sidebar
                  collapsed={false}
                  onCollapse={() => setMobileMenuOpen(false)}
                  onNavigate={() => setMobileMenuOpen(false)}
                />
              </div>
            </>
          )}

          {/* Main Content */}
          <main id="main-content" className="flex-1 min-w-0">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/video/:videoId" element={<VideoPlayer />} />
              <Route path="/channel/:username" element={<ChannelProfile />} />
              <Route path="/tweets" element={<Tweets />} />
              <Route
                path="/playlists"
                element={
                  <ProtectedRoute>
                    <Playlists />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/liked"
                element={
                  <ProtectedRoute>
                    <LikedVideos />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <WatchHistory />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/upload"
                element={
                  <ProtectedRoute>
                    <UploadVideo />
                  </ProtectedRoute>
                }
              />
              <Route
                path="*"
                element={
                  <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
                    <h1 className="text-5xl font-extrabold tracking-tight mb-2">404</h1>
                    <p className="text-[var(--fg-muted)] text-[16px] mb-6">
                      This page could not be found.
                    </p>
                    <Link to="/" className="btn-studio no-underline">
                      Return Home
                    </Link>
                  </div>
                }
              />
            </Routes>
          </main>
        </div>
      )}

      {!isFullPage && <MobileNav />}
    </div>
  )
}

function App() {
  const [introDone, setIntroDone] = useState(false)
  const handleIntroComplete = useCallback(() => {
    setIntroDone(true)
  }, [])

  return (
    <BrowserRouter>
      <ThemeProvider>
        <PlaybackProvider>
          <AuthProvider>
            {!introDone && <LoadingScreen onComplete={handleIntroComplete} />}
            <AppLayout />
          </AuthProvider>
        </PlaybackProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
