import { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext(null)

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('ddtube_theme') || 'light'
    } catch {
      return 'light'
    }
  })

  useEffect(() => {
    const root = document.documentElement
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (theme === 'dark') {
      root.classList.add('dark')
      if (metaTheme) metaTheme.setAttribute('content', '#1e1814')
    } else {
      root.classList.remove('dark')
      if (metaTheme) metaTheme.setAttribute('content', '#f0ead2')
    }
    try {
      localStorage.setItem('ddtube_theme', theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
