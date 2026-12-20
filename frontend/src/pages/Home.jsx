import { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Play, ArrowRight, Sparkles, MessageSquare, Film, Orbit, LayoutGrid } from 'lucide-react'
import VideoCard from '../components/VideoCard'
import TweetCard from '../components/TweetCard'
import CategoryFilter from '../components/CategoryFilter'
import ScrollReveal from '../components/ScrollReveal'
import RetroTelevision from '../components/RetroTelevision'
import HelixVideoGallery from '../components/HelixVideoGallery'
import { MOCK_VIDEOS, MOCK_TWEETS } from '../data/mockData'
import api from '../api/axios'

const Home = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategory = searchParams.get('category') || 'All'
  const searchQuery = searchParams.get('search') || ''
  const isTrending = searchParams.get('trending') === 'true'

  const [backendVideos, setBackendVideos] = useState([])
  const [viewMode, setViewMode] = useState('helix')

  useEffect(() => {
    let ignore = false
    api
      .get('/videos/getallvideo?limit=12')
      .then((res) => {
        const docs = res.data?.data?.docs
        if (!ignore && Array.isArray(docs) && docs.length > 0) {
          setBackendVideos(docs)
        }
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

  const allVideos = useMemo(() => {
    const merged = [...backendVideos, ...MOCK_VIDEOS]
    if (isTrending) {
      return [...merged].sort((a, b) => (b.view || 0) - (a.view || 0))
    }
    return merged
  }, [backendVideos, isTrending])

  const filteredVideos = useMemo(() => {
    return allVideos.filter((v) => {
      const catMatch =
        activeCategory === 'All' ||
        (activeCategory === 'Long Videos' &&
          Boolean(v.isLongVideo || (v.duration && v.duration >= 480))) ||
        (v.category && v.category.toLowerCase() === activeCategory.toLowerCase())
      if (!catMatch) return false

      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase()
      const haystack = `${v.title} ${v.description || ''} ${v.category || ''} ${
        v.owner?.username || ''
      } ${v.owner?.fullName || ''}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [allVideos, activeCategory, searchQuery])

  const handleCategoryChange = (cat) => {
    const next = new URLSearchParams(searchParams)
    if (cat === 'All') next.delete('category')
    else next.set('category', cat)
    setSearchParams(next)
  }

  const featuredVideoTweets = useMemo(
    () => MOCK_TWEETS.filter((t) => t.type === 'video').slice(0, 4),
    []
  )

  return (
    <div className="pb-24 lg:pb-14">
      {/* ═══ LANDING HERO WITH OLD-STYLE RETRO CRT TELEVISION ═══ */}
      <section className="relative overflow-hidden border-b border-[var(--hairline)]">
        <div className="ruler-ticks" aria-hidden="true" />

        <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left: Editorial Copy */}
            <div className="lg:col-span-5 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--hairline)] shadow-sm text-[12px] font-semibold text-[var(--fg-muted)] mb-5">
                <Sparkles size={13} className="text-[var(--highlight-deep)]" aria-hidden="true" />
                <span>Retro CRT Broadcast · Food, Places, Animals, Cars</span>
              </div>

              <h1 className="text-[clamp(2.15rem,5vw,3.65rem)] font-extrabold tracking-[-0.035em] leading-[1.04] text-[var(--fg-strong)] text-balance mb-5">
                Stories already.
                <br />
                Now watch them{' '}
                <span className="font-normal text-[var(--terracotta)]">(</span>{' '}
                <span className="px-2.5 py-0.5 rounded-xl bg-[var(--highlight)] text-[#2c221d] inline-block">
                  move
                </span>{' '}
                <span className="font-normal text-[var(--terracotta)]">)</span>
              </h1>

              <p className="text-[15px] sm:text-[17px] leading-relaxed text-[var(--fg-muted)] max-w-[460px] mb-7">
                Tune into live creator streams on our vintage CRT television, then scroll
                down to spin every video card through a 3D tornado helix.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#video-grid"
                  className="btn-studio no-underline px-6 py-3 text-[14px]"
                >
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                  Spin Video Helix
                </a>
                <Link
                  to="/tweets"
                  className="btn-studio-outline no-underline px-6 py-3 text-[14px]"
                >
                  <MessageSquare size={15} aria-hidden="true" />
                  Video Tweets
                </Link>
              </div>

              {/* Studio Highlights */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4 mt-8 pt-6 border-t border-[var(--hairline)]">
                {[
                  { num: '01', label: 'Retro CRT', val: 'Live TV' },
                  { num: '02', label: 'Scroll Motion', val: 'Helix 3D' },
                  { num: '03', label: 'Video Tweets', val: 'Live Clips' },
                ].map((stat) => (
                  <div
                    key={stat.num}
                    className="p-2.5 sm:p-3 rounded-xl bg-[var(--surface-elevated)] backdrop-blur-sm border border-[var(--hairline)] shadow-sm"
                  >
                    <div className="text-[11px] font-semibold text-[var(--terracotta)] tabular-nums">
                      {stat.num}
                    </div>
                    <div className="text-[13px] sm:text-[14px] font-bold text-[var(--fg-strong)] mt-0.5">
                      {stat.val}
                    </div>
                    <div className="text-[11px] sm:text-[12px] text-[var(--fg-muted)] truncate">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Vintage CRT Television Playing Video */}
            <div className="lg:col-span-7">
              <RetroTelevision videos={allVideos} />
            </div>
          </div>
        </div>
      </section>

      {/* ═══ TORNADO / HELIX 3D SCROLL VIDEO CARD LIBRARY ═══ */}
      <section
        id="video-grid"
        className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12"
      >
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--fg-strong)] flex items-center gap-2.5">
                <Film size={21} className="text-[var(--highlight-deep)]" aria-hidden="true" />
                {searchQuery
                  ? `Results for “${searchQuery}”`
                  : isTrending
                  ? 'Trending Motion'
                  : 'Explore Library'}
              </h2>
              <p className="text-[13px] sm:text-[14px] text-[var(--fg-muted)] mt-1">
                Scroll to spin cards in a tornado helix · Hover any card to bring it right up front.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <div
                className="inline-flex items-center p-1 rounded-full bg-[var(--surface)] border border-[var(--hairline)]"
                role="group"
                aria-label="Library layout mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('helix')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                    viewMode === 'helix'
                      ? 'bg-[var(--highlight)] text-[#2c221d]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg-strong)]'
                  }`}
                >
                  <Orbit size={13} aria-hidden="true" />
                  <span>Helix</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[var(--highlight)] text-[#2c221d]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg-strong)]'
                  }`}
                >
                  <LayoutGrid size={13} aria-hidden="true" />
                  <span>Grid</span>
                </button>
              </div>

              <span className="text-[13px] font-semibold text-[var(--fg-muted)] bg-[var(--surface-sage)] px-3 py-1 rounded-full tabular-nums">
                {filteredVideos.length} {filteredVideos.length === 1 ? 'video' : 'videos'}
              </span>
            </div>
          </div>

          <div className="mb-7">
            <CategoryFilter active={activeCategory} onChange={handleCategoryChange} />
          </div>
        </ScrollReveal>

        {filteredVideos.length > 0 ? (
          viewMode === 'helix' ? (
            <HelixVideoGallery videos={filteredVideos} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
              {filteredVideos.map((video, idx) => (
                <ScrollReveal key={video._id} delay={(idx % 4) * 70}>
                  <VideoCard video={video} />
                </ScrollReveal>
              ))}
            </div>
          )
        ) : (
          <ScrollReveal>
            <div className="studio-panel p-10 sm:p-14 text-center">
              <p className="text-[17px] font-semibold text-[var(--fg-strong)] mb-1.5">
                No matching videos found
              </p>
              <p className="text-[14px] text-[var(--fg-muted)] mb-5">
                Try another category or clear your search filter.
              </p>
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="btn-studio"
              >
                Reset Filters
              </button>
            </div>
          </ScrollReveal>
        )}
      </section>

      {/* ═══ SCROLL-REVEAL VIDEO TWEETS SECTION ═══ */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-8 border-t border-[var(--hairline)]">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--fg-strong)] flex items-center gap-2.5">
                <MessageSquare size={21} className="text-[var(--highlight-deep)]" aria-hidden="true" />
                Latest Video Tweets
              </h2>
              <p className="text-[13px] sm:text-[14px] text-[var(--fg-muted)] mt-1">
                Short-form clips & creator dispatches across food, travel, wildlife, and cars.
              </p>
            </div>
            <Link to="/tweets" className="btn-studio-outline no-underline text-[13px] self-start">
              View all tweets <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {featuredVideoTweets.map((tweet, idx) => (
            <ScrollReveal key={tweet._id} delay={(idx % 2) * 90}>
              <TweetCard tweet={tweet} />
            </ScrollReveal>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Home
