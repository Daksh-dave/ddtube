import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Users, Eye, Video, Heart, TrendingUp, BarChart2, Upload } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { formatViews, timeAgo } from '../components/VideoCard'
import ScrollReveal from '../components/ScrollReveal'
import { MOCK_VIDEOS } from '../data/mockData'
import api from '../api/axios'

const MOCK_STATS = {
  totalVideos: 8,
  totalViews: 2172900,
  totalSubscribers: 48200,
  totalLikes: 159560,
}

const CHART_DATA = [
  { label: 'Mon', value: 12000 },
  { label: 'Tue', value: 18000 },
  { label: 'Wed', value: 14000 },
  { label: 'Thu', value: 24000 },
  { label: 'Fri', value: 32000 },
  { label: 'Sat', value: 48000 },
  { label: 'Sun', value: 38000 },
]

const StatCard = ({ icon: Icon, label, value, change }) => (
  <div className="studio-card p-5">
    <div className="flex items-center justify-between mb-3">
      <div className="w-10 h-10 rounded-xl bg-[var(--surface-sage)] text-[var(--fg-strong)] flex items-center justify-center border border-[var(--hairline)]">
        <Icon size={18} aria-hidden="true" />
      </div>
      {change && (
        <span className="text-[11px] font-bold text-[#2c221d] bg-[#adc178] px-2.5 py-0.5 rounded-full tabular-nums">
          +{change}%
        </span>
      )}
    </div>
    <div className="text-[28px] font-extrabold tracking-[-0.03em] text-[var(--fg-strong)] tabular-nums">
      {formatViews(value)}
    </div>
    <div className="text-[13px] text-[var(--fg-muted)] mt-0.5">{label}</div>
  </div>
)

const BarChart = ({ data }) => {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="flex items-end gap-2.5 h-32 pt-2">
      {data.map((item) => (
        <div key={item.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
          <div
            className="w-full rounded-t-md bg-[#adc178] border border-[var(--terracotta)]/30 transition-[height] duration-500 min-h-[4px]"
            style={{ height: `${(item.value / max) * 100}%` }}
          />
          <span className="text-[11px] text-[var(--fg-subtle)] tabular-nums">{item.label}</span>
        </div>
      ))}
    </div>
  )
}

const Dashboard = () => {
  const { currentUser } = useAuth()
  const [stats, setStats] = useState(MOCK_STATS)
  const [videos, setVideos] = useState(MOCK_VIDEOS.slice(0, 5))

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/getchannelstats').catch(() => null),
      api.get('/dashboard/getchannelvideos').catch(() => null),
    ]).then(([statsRes, videosRes]) => {
      const sData = statsRes?.data?.data
      if (sData) {
        setStats((prev) => ({
          totalVideos: sData.totalVideos ?? prev.totalVideos,
          totalViews: sData.totalViews ?? prev.totalViews,
          totalSubscribers: sData.totalSubscribers ?? prev.totalSubscribers,
          totalLikes: sData.totalLikes ?? prev.totalLikes,
        }))
      }
      const vData = videosRes?.data?.data
      if (Array.isArray(vData) && vData.length > 0) {
        setVideos(vData)
      }
    })
  }, [])

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 pb-24 lg:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3.5">
          <img
            src={currentUser?.avatar || 'https://i.pravatar.cc/150?img=10'}
            alt={currentUser?.fullName || 'Creator'}
            width={52}
            height={52}
            className="w-[52px] h-[52px] rounded-full object-cover border-2 border-[var(--terracotta)]"
          />
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[var(--fg-strong)]">
              Creator Dashboard
            </h1>
            <p className="text-[14px] text-[var(--fg-muted)]">
              Welcome back, {currentUser?.fullName || 'Creator'}
            </p>
          </div>
        </div>

        <Link to="/upload" className="btn-studio no-underline">
          <Upload size={15} aria-hidden="true" />
          Upload Video
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <ScrollReveal delay={0}><StatCard icon={Video} label="Total Videos" value={stats.totalVideos} change={12} /></ScrollReveal>
        <ScrollReveal delay={60}><StatCard icon={Eye} label="Total Views" value={stats.totalViews} change={18} /></ScrollReveal>
        <ScrollReveal delay={120}><StatCard icon={Users} label="Subscribers" value={stats.totalSubscribers} change={23} /></ScrollReveal>
        <ScrollReveal delay={180}><StatCard icon={Heart} label="Total Likes" value={stats.totalLikes} change={15} /></ScrollReveal>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <ScrollReveal>
          <div className="studio-panel p-5">
            <h2 className="text-[16px] font-bold text-[var(--fg-strong)] flex items-center gap-2 mb-4">
              <BarChart2 size={17} className="text-[var(--highlight-deep)]" aria-hidden="true" />
              Weekly Views
            </h2>
            <BarChart data={CHART_DATA} />
          </div>
        </ScrollReveal>

        <ScrollReveal delay={80}>
          <div className="studio-panel p-5">
            <h2 className="text-[16px] font-bold text-[var(--fg-strong)] flex items-center gap-2 mb-4">
              <TrendingUp size={17} className="text-[var(--highlight-deep)]" aria-hidden="true" />
              Subscriber Growth
            </h2>
            <BarChart
              data={[
                { label: 'Jul', value: 8000 },
                { label: 'Aug', value: 15000 },
                { label: 'Sep', value: 22000 },
                { label: 'Oct', value: 35000 },
                { label: 'Nov', value: 48200 },
              ]}
            />
          </div>
        </ScrollReveal>
      </div>

      <ScrollReveal>
        <div className="studio-panel p-5">
          <h2 className="text-[17px] font-bold text-[var(--fg-strong)] flex items-center gap-2 mb-4">
            <Video size={18} className="text-[var(--highlight-deep)]" aria-hidden="true" />
            Channel Videos
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[var(--hairline)]">
                  {['Video', 'Views', 'Likes', 'Published', 'Status'].map((h) => (
                    <th
                      key={h}
                      className="py-2.5 px-3 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--fg-subtle)]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {videos.map((video) => {
                  const published = video.isPublished ?? true
                  return (
                    <tr
                      key={video._id}
                      className="border-b border-[var(--hairline)] last:border-b-0 hover:bg-[var(--surface-sage)]/50 transition-colors"
                    >
                      <td className="py-3 px-3">
                        <Link to={`/video/${video._id}`} className="flex items-center gap-3 no-underline text-inherit">
                          <img
                            src={video.thumbnail}
                            alt={video.title}
                            width={64}
                            height={40}
                            className="w-16 h-10 rounded-md object-cover shrink-0"
                          />
                          <span className="font-semibold text-[var(--fg-strong)] truncate max-w-[240px]">
                            {video.title}
                          </span>
                        </Link>
                      </td>
                      <td className="py-3 px-3 text-[var(--fg-muted)] tabular-nums">
                        {formatViews(video.view ?? video.views ?? 0)}
                      </td>
                      <td className="py-3 px-3 text-[var(--fg-muted)] tabular-nums">
                        {formatViews(video.likes ?? 0)}
                      </td>
                      <td className="py-3 px-3 text-[var(--fg-muted)] whitespace-nowrap">
                        {timeAgo(video.createdAt)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            published
                              ? 'bg-[#adc178] text-[#2c221d]'
                              : 'bg-[var(--terracotta-soft)] text-[var(--fg-strong)]'
                          }`}
                        >
                          {published ? 'Published' : 'Draft'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </ScrollReveal>
    </div>
  )
}

export default Dashboard
