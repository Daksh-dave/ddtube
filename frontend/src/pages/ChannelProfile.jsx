import { useState, useEffect, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { Users, Video, Bell, Check } from 'lucide-react'
import VideoCard from '../components/VideoCard'
import TweetCard from '../components/TweetCard'
import ScrollReveal from '../components/ScrollReveal'
import { MOCK_VIDEOS, MOCK_TWEETS } from '../data/mockData'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import {
  formatSubscriberCount,
  getDemoSubscriptionState,
  isObjectId,
  toggleChannelSubscription,
} from '../utils/subscriptions'
import toast from 'react-hot-toast'

const ChannelProfile = () => {
  const { username } = useParams()
  const { isAuthenticated, currentUser } = useAuth()

  const fallbackChannel = useMemo(() => {
    const matchedVideos = MOCK_VIDEOS.filter(
      (v) => v.owner?.username?.toLowerCase() === username?.toLowerCase()
    )
    const matchedTweets = MOCK_TWEETS.filter(
      (t) => t.owner?.username?.toLowerCase() === username?.toLowerCase()
    )
    const owner = matchedVideos[0]?.owner || matchedTweets[0]?.owner || (
      currentUser?.username === username ? currentUser : null
    ) || {
      _id: 'u3',
      username: username || 'wildlifePro',
      fullName: username || 'Wildlife Pro',
      avatar: 'https://i.pravatar.cc/150?img=3',
      subscribersCount: 128400,
    }
    return {
      ...owner,
      coverImage:
        owner.coverImage ||
        matchedVideos[0]?.thumbnail ||
        'https://images.unsplash.com/photo-1546182990-dffeafbe841d?w=1200&q=80',
      description:
        'Creator studio on DDtube — sharing curated HD videos and live motion tweets.',
      videos: matchedVideos.length > 0 ? matchedVideos : MOCK_VIDEOS.slice(0, 2),
      tweets: matchedTweets,
    }
  }, [username, currentUser])

  const [channel, setChannel] = useState(fallbackChannel)
  const [loading, setLoading] = useState(false)
  const [subscribed, setSubscribed] = useState(false)
  const [subscriberCount, setSubscriberCount] = useState(fallbackChannel.subscribersCount || 0)
  const [subscribing, setSubscribing] = useState(false)
  const [activeTab, setActiveTab] = useState('videos')

  useEffect(() => {
    setChannel(fallbackChannel)
    const demoKey = fallbackChannel.username || fallbackChannel._id
    const demoState = getDemoSubscriptionState(demoKey, fallbackChannel.subscribersCount || 0)
    setSubscribed(demoState.isSubscribed)
    setSubscriberCount(demoState.subscribersCount)

    if (!isAuthenticated || !username) return

    setLoading(true)
    api
      .get(`/users/${encodeURIComponent(username)}/getuserchannelprofile`)
      .then((res) => {
        const data = res.data?.data || res.data
        if (data) {
          const nextCount = Number(data.subscribersCount ?? 0)
          setChannel((prev) => ({
            ...prev,
            ...data,
            subscribersCount: nextCount,
          }))
          setSubscribed(Boolean(data.isSubscribed))
          setSubscriberCount(nextCount)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [username, isAuthenticated, fallbackChannel])

  const handleSubscribe = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to subscribe')
      return
    }
    if (subscribing) return

    const demoKey = channel.username || channel._id
    setSubscribing(true)
    try {
      const next = await toggleChannelSubscription({
        channelId: isObjectId(channel._id) ? channel._id : null,
        demoKey,
        currentlySubscribed: subscribed,
        currentCount: subscriberCount,
      })
      setSubscribed(next.isSubscribed)
      setSubscriberCount(next.subscribersCount)
      setChannel((prev) => ({ ...prev, subscribersCount: next.subscribersCount }))
      toast.success(next.isSubscribed ? 'Subscribed to channel' : 'Unsubscribed')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update subscription')
    } finally {
      setSubscribing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner" role="status" aria-label="Loading channel" />
      </div>
    )
  }

  return (
    <div className="pb-24 lg:pb-12">
      <div
        className="h-44 sm:h-60 bg-[var(--stage)] relative overflow-hidden"
        style={
          channel.coverImage
            ? { backgroundImage: `url(${channel.coverImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }
            : undefined
        }
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#231b16]/80 via-[#231b16]/25 to-transparent" />
      </div>

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 relative z-10 mb-6">
          <img
            src={channel.avatar}
            alt={channel.fullName}
            width={104}
            height={104}
            className="w-24 h-24 sm:w-[104px] sm:h-[104px] rounded-full object-cover border-4 border-[var(--bg)] shadow-lg shrink-0 bg-[var(--surface)]"
          />

          <div className="flex-1 min-w-0">
            <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-[-0.025em] text-[var(--fg-strong)] truncate">
              {channel.fullName}
            </h1>
            <p className="text-[14px] text-[var(--fg-muted)] tabular-nums">
              @{channel.username} · {formatSubscriberCount(subscriberCount)} subscribers
            </p>
            {channel.description && (
              <p className="text-[14px] text-[var(--fg-muted)] max-w-[640px] mt-1.5 leading-relaxed">
                {channel.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleSubscribe}
            disabled={subscribing}
            aria-pressed={subscribed}
            className={
              subscribed
                ? 'btn-studio-outline !border-[var(--highlight-deep)] !bg-[var(--surface-sage)] !text-[var(--fg-strong)]'
                : 'btn-studio'
            }
          >
            {subscribed ? <Check size={15} aria-hidden="true" /> : <Bell size={15} aria-hidden="true" />}
            {subscribed ? 'Subscribed' : 'Subscribe'}
          </button>
        </div>

        <div className="flex flex-wrap gap-6 mb-6 text-[14px] text-[var(--fg-muted)] tabular-nums">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-[var(--highlight-deep)]" aria-hidden="true" />
            <strong className="text-[var(--fg-strong)]">{formatSubscriberCount(subscriberCount)}</strong>
            <span>Subscribers</span>
          </div>
          <div className="flex items-center gap-2">
            <Video size={16} className="text-[var(--highlight-deep)]" aria-hidden="true" />
            <strong className="text-[var(--fg-strong)]">{channel.videos?.length || 0}</strong>
            <span>Videos</span>
          </div>
        </div>

        <div className="flex gap-2 border-b border-[var(--hairline)] pb-3 mb-6" role="tablist">
          {['videos', 'tweets'].map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`chip-studio capitalize ${activeTab === tab ? 'active' : ''}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'videos' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {(channel.videos || []).map((video, idx) => (
              <ScrollReveal key={video._id} delay={(idx % 3) * 60}>
                <VideoCard video={video} />
              </ScrollReveal>
            ))}
          </div>
        )}

        {activeTab === 'tweets' && (
          channel.tweets?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
              {channel.tweets.map((tweet, idx) => (
                <ScrollReveal key={tweet._id} delay={(idx % 2) * 60}>
                  <TweetCard tweet={tweet} />
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <div className="studio-panel p-12 text-center text-[var(--fg-muted)]">
              No tweets published on this channel yet.
            </div>
          )
        )}
      </div>
    </div>
  )
}

export default ChannelProfile
