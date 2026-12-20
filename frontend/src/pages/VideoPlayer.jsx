import { useState, useEffect, useMemo, useRef, useId, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ThumbsUp, Eye, Share2, Bell, Check, MessageSquare, Send, Clock } from 'lucide-react'
import { formatDuration, formatViews, timeAgo } from '../components/VideoCard'
import ScrollReveal from '../components/ScrollReveal'
import PlaybackControlsBar from '../components/PlaybackControlsBar'
import VideoStageOverlay from '../components/VideoStageOverlay'
import { MOCK_VIDEOS, MOCK_COMMENTS } from '../data/mockData'
import { useAuth } from '../context/AuthContext'
import { usePlayback } from '../context/PlaybackContext'
import {
  formatSubscriberCount,
  getDemoSubscriptionState,
  isObjectId,
  toggleChannelSubscription,
} from '../utils/subscriptions'
import {
  getAvailablePixelRates,
  getPixelRenderFilter,
  resolveStreamUrl,
  seekMediaBy,
  seekMediaTo,
  syncMediaAudio,
} from '../utils/videoPlayback'
import api from '../api/axios'
import toast from 'react-hot-toast'

const VideoPlayer = () => {
  const { videoId } = useParams()
  const instanceId = useId()
  const audioId = `player-${instanceId}`
  const { isAuthenticated, currentUser } = useAuth()
  const {
    playbackSpeed,
    setPlaybackSpeed,
    playerPixelRate,
    setPlayerPixelRate,
    activeAudioId,
    claimAudio,
    releaseAudio,
  } = usePlayback()

  const fallbackVideo = useMemo(
    () => MOCK_VIDEOS.find((v) => v._id === videoId) || MOCK_VIDEOS[0],
    [videoId]
  )

  const [video, setVideo] = useState(fallbackVideo)
  const [loading, setLoading] = useState(false)
  const [liked, setLiked] = useState(false)
  const [subscribed, setSubscribed] = useState(false)
  const [subscriberCount, setSubscriberCount] = useState(fallbackVideo.owner?.subscribersCount || 0)
  const [subscribing, setSubscribing] = useState(false)
  const [likeCount, setLikeCount] = useState(fallbackVideo.likes || 0)
  const [comments, setComments] = useState(MOCK_COMMENTS)
  const [commentText, setCommentText] = useState('')
  const [postingComment, setPostingComment] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(fallbackVideo.duration || 0)
  const [bufferedEnd, setBufferedEnd] = useState(0)
  const [isLooping, setIsLooping] = useState(false)
  const [isStageHovered, setIsStageHovered] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const stageContainerRef = useRef(null)
  const videoRef = useRef(null)
  const audioRef = useRef(null)
  const pendingRestoreRef = useRef(null)
  const userPausedRef = useRef(false)

  useEffect(() => {
    userPausedRef.current = false
    setVideo(fallbackVideo)
    setLikeCount(fallbackVideo.likes || 0)
    setLiked(false)
    if (isObjectId(videoId)) {
      setSubscribed(false)
      setSubscriberCount(0)
    } else {
      const demoKey = fallbackVideo.owner?.username || fallbackVideo.owner?._id
      const demoState = getDemoSubscriptionState(demoKey, fallbackVideo.owner?.subscribersCount || 0)
      setSubscribed(demoState.isSubscribed)
      setSubscriberCount(demoState.subscribersCount)
    }
    setPlaying(false)
    setCurrentTime(0)
    setDuration(fallbackVideo.duration || 0)
    setBufferedEnd(0)

    if (isObjectId(videoId)) {
      setLoading(true)
      Promise.all([
        api.get(`/videos/${videoId}`),
        api.get(`/comments/${videoId}/getallcomments`).catch(() => null),
      ])
        .then(([videoRes, commentsRes]) => {
          const vData = videoRes.data?.data || videoRes.data
          if (vData) {
            setVideo(vData)
            setLiked(Boolean(vData.isLiked))
            setLikeCount(vData.likes || 0)
            setSubscribed(Boolean(vData.isSubscribed ?? vData.owner?.isSubscribed))
            setSubscriberCount(Number(vData.owner?.subscribersCount ?? 0))
          }
          const cDocs = commentsRes?.data?.data?.docs || commentsRes?.data?.data
          if (Array.isArray(cDocs)) {
            setComments(cDocs)
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }
  }, [videoId, fallbackVideo])

  const handleLike = async () => {
    if (!isAuthenticated) {
      setLikeCount((c) => (liked ? c - 1 : c + 1))
      setLiked((l) => !l)
      return
    }
    try {
      await api.post(`/likes/${videoId}/togglevideolike`)
    } catch {
      // Optimistic fallback for curated demo videos
    }
    setLikeCount((c) => (liked ? c - 1 : c + 1))
    setLiked((l) => !l)
  }

  const handleSubscribe = async () => {
    if (!isAuthenticated) {
      toast.error('Sign in to subscribe to channels')
      return
    }
    if (subscribing) return

    const channelId = video.owner?._id
    const demoKey = video.owner?.username || channelId
    setSubscribing(true)
    try {
      const next = await toggleChannelSubscription({
        channelId,
        demoKey,
        currentlySubscribed: subscribed,
        currentCount: subscriberCount,
      })
      setSubscribed(next.isSubscribed)
      setSubscriberCount(next.subscribersCount)
      toast.success(next.isSubscribed ? 'Subscribed to channel' : 'Unsubscribed')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update subscription')
    } finally {
      setSubscribing(false)
    }
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim()) return

    setPostingComment(true)
    const content = commentText.trim()

    if (isAuthenticated && /^[a-f\d]{24}$/i.test(videoId)) {
      try {
        const res = await api.post(`/comments/${videoId}/addcomment`, { content })
        const created = res.data?.data
        if (created) {
          setComments((prev) => [
            { ...created, owner: currentUser || created.owner },
            ...prev,
          ])
          setCommentText('')
          toast.success('Comment posted')
          setPostingComment(false)
          return
        }
      } catch {
        // Fall back to local optimistic append
      }
    }

    setComments((prev) => [
      {
        _id: `local-${Date.now()}`,
        content,
        owner: currentUser || {
          username: 'viewer',
          fullName: 'Guest Viewer',
          avatar: 'https://i.pravatar.cc/150?img=12',
        },
        createdAt: new Date().toISOString(),
        likes: 0,
      },
      ...prev,
    ])
    setCommentText('')
    setPostingComment(false)
    toast.success('Comment added')
  }

  const suggestedVideos = useMemo(
    () => MOCK_VIDEOS.filter((v) => v._id !== video._id).slice(0, 6),
    [video._id]
  )

  const availablePixelRates = useMemo(() => getAvailablePixelRates(video), [video])
  const effectivePixelRate =
    availablePixelRates.length === 0
      ? 'HD'
      : availablePixelRates.includes(playerPixelRate)
      ? playerPixelRate
      : '1080p'

  const streamUrl = useMemo(
    () => resolveStreamUrl(video, effectivePixelRate),
    [video, effectivePixelRate]
  )

  const hasPairedAudio = Boolean(video.audioUrl)
  const isAudioLive = !isMuted && activeAudioId === audioId

  useEffect(() => {
    claimAudio(audioId)
    return () => {
      releaseAudio(audioId)
    }
  }, [audioId, claimAudio, releaseAudio])

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(stageContainerRef.current && document.fullscreenElement === stageContainerRef.current))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  useEffect(() => {
    syncMediaAudio({
      videoEl: videoRef.current,
      audioEl: audioRef.current,
      hasPairedAudio,
      shouldPlayAudio: isAudioLive,
      playbackRate: playbackSpeed,
      syncVideoMuteToAudio: true,
    })
  }, [playbackSpeed, videoId, video.audioUrl, streamUrl, hasPairedAudio, isAudioLive])

  const handlePixelRateChange = (nextRate) => {
    const el = videoRef.current
    if (el) {
      pendingRestoreRef.current = {
        time: el.currentTime || 0,
        wasPlaying: !el.paused,
      }
    }
    setPlayerPixelRate(nextRate)
  }

  const handleToggleMute = () => {
    const nextMuted = isAudioLive
    const el = videoRef.current
    if (nextMuted) {
      setIsMuted(true)
      releaseAudio(audioId)
      syncMediaAudio({
        videoEl: el,
        audioEl: audioRef.current,
        hasPairedAudio,
        shouldPlayAudio: false,
        playbackRate: playbackSpeed,
        syncVideoMuteToAudio: true,
      })
    } else {
      claimAudio(audioId)
      setIsMuted(false)
      if (el && el.paused) {
        el.play().catch(() => {})
      }
      syncMediaAudio({
        videoEl: el,
        audioEl: audioRef.current,
        hasPairedAudio,
        shouldPlayAudio: true,
        playbackRate: playbackSpeed,
        syncVideoMuteToAudio: true,
      })
    }
  }

  const handleLoadedMetadata = (e) => {
    const el = e.currentTarget
    el.playbackRate = playbackSpeed
    el.muted = !isAudioLive
    if (Number.isFinite(el.duration) && el.duration > 0) {
      setDuration(el.duration)
    }
    if (pendingRestoreRef.current) {
      const { time, wasPlaying } = pendingRestoreRef.current
      pendingRestoreRef.current = null
      if (time > 0 && Number.isFinite(el.duration) && time < el.duration) {
        el.currentTime = time
        setCurrentTime(time)
      }
      if (wasPlaying) {
        el.play().catch(() => {
          el.muted = true
          setIsMuted(true)
          releaseAudio(audioId)
          el.play().catch(() => {})
        })
      }
      return
    }
    if (!userPausedRef.current) {
      el.play().catch(() => {
        el.muted = true
        setIsMuted(true)
        releaseAudio(audioId)
        el.play().catch(() => {})
      })
    }
  }

  const handleVideoPlay = () => {
    userPausedRef.current = false
    setPlaying(true)
    if (!isMuted) {
      claimAudio(audioId)
    }
    if (audioRef.current && video.audioUrl && !isMuted) {
      syncMediaAudio({
        videoEl: videoRef.current,
        audioEl: audioRef.current,
        hasPairedAudio: true,
        shouldPlayAudio: true,
        playbackRate: playbackSpeed,
        syncVideoMuteToAudio: true,
      }).catch(() => {
        setIsMuted(true)
        releaseAudio(audioId)
        if (videoRef.current) videoRef.current.muted = true
      })
    }
  }

  const handleVideoPause = () => {
    setPlaying(false)
    if (audioRef.current) {
      audioRef.current.pause()
    }
  }

  const handleTogglePlay = useCallback(() => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      userPausedRef.current = false
      el.play().catch(() => {
        el.muted = true
        setIsMuted(true)
        releaseAudio(audioId)
        el.play().catch(() => {})
      })
    } else {
      userPausedRef.current = true
      el.pause()
    }
  }, [audioId, releaseAudio])

  const handleSeekBy = useCallback(
    (delta) => {
      const next = seekMediaBy(videoRef.current, audioRef.current, delta, { hasPairedAudio })
      setCurrentTime(next)
    },
    [hasPairedAudio]
  )

  const handleSeekTo = useCallback(
    (target) => {
      const next = seekMediaTo(videoRef.current, audioRef.current, target, { hasPairedAudio })
      setCurrentTime(next)
    },
    [hasPairedAudio]
  )

  const handleToggleFullscreen = useCallback(() => {
    const container = stageContainerRef.current
    if (!container) return
    if (document.fullscreenElement === container) {
      document.exitFullscreen?.().catch(() => {})
    } else {
      container.requestFullscreen?.().catch(() => {})
    }
  }, [])

  const handleVolumeChange = (e) => {
    const el = e.currentTarget
    const mutedNow = el.muted || el.volume === 0
    setIsMuted(mutedNow)
    if (mutedNow) {
      releaseAudio(audioId)
    } else {
      claimAudio(audioId)
    }
    const audioEl = audioRef.current
    if (audioEl) {
      audioEl.playbackRate = playbackSpeed
      audioEl.muted = mutedNow
      audioEl.volume = Math.min(1, el.volume * 0.65)
      if (mutedNow) audioEl.pause()
      else if (!el.paused && video.audioUrl) audioEl.play().catch(() => {})
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner" role="status" aria-label="Loading video" />
      </div>
    )
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="min-w-0">
          <div
            className="rounded-[20px] overflow-hidden bg-[var(--stage)] border border-[var(--hairline)] mb-5"
            style={{ boxShadow: 'var(--card-shadow-hover)' }}
          >
            <div className="ruler-ticks-dark" aria-hidden="true" />
            {video.audioUrl && (
              <audio
                ref={audioRef}
                key={video.audioUrl}
                src={video.audioUrl}
                loop
                preload="auto"
                muted={!isAudioLive}
              />
            )}
            <div
              ref={stageContainerRef}
              onMouseEnter={() => setIsStageHovered(true)}
              onMouseLeave={() => setIsStageHovered(false)}
              className="relative aspect-video bg-black overflow-hidden"
            >
              <video
                ref={videoRef}
                key={streamUrl || video._id}
                src={streamUrl}
                poster={video.thumbnail}
                autoPlay
                loop={isLooping}
                muted={!isAudioLive}
                playsInline
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
                onProgress={(e) => {
                  const el = e.currentTarget
                  if (el.buffered?.length > 0) {
                    setBufferedEnd(el.buffered.end(el.buffered.length - 1))
                  }
                }}
                onPlay={handleVideoPlay}
                onPause={handleVideoPause}
                onEnded={handleVideoPause}
                onVolumeChange={handleVolumeChange}
                onRateChange={(e) => {
                  if (audioRef.current) {
                    audioRef.current.playbackRate = e.currentTarget.playbackRate
                  }
                }}
                style={{ filter: getPixelRenderFilter(effectivePixelRate) }}
                className="w-full h-full object-contain transition-[filter] duration-200"
              />

              <VideoStageOverlay
                variant="player"
                playing={playing}
                currentTime={currentTime}
                duration={duration}
                bufferedEnd={bufferedEnd}
                isHovered={isStageHovered}
                isAudioLive={isAudioLive}
                playbackRate={playbackSpeed}
                onPlaybackRateChange={setPlaybackSpeed}
                availablePixelRates={availablePixelRates}
                pixelRate={effectivePixelRate}
                onPixelRateChange={handlePixelRateChange}
                isLooping={isLooping}
                onToggleLoop={() => setIsLooping((l) => !l)}
                onTogglePlay={handleTogglePlay}
                onToggleMute={handleToggleMute}
                onSeekBy={handleSeekBy}
                onSeekTo={handleSeekTo}
                onToggleFullscreen={handleToggleFullscreen}
                isFullscreen={isFullscreen}
              />
            </div>
            <PlaybackControlsBar
              pixelRate={effectivePixelRate}
              onPixelRateChange={handlePixelRateChange}
              availablePixelRates={availablePixelRates}
              playbackSpeed={playbackSpeed}
              onPlaybackSpeedChange={setPlaybackSpeed}
              isMuted={!isAudioLive}
              onToggleMute={handleToggleMute}
            />
          </div>

          <div className="mb-4">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {video.category && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#adc178] text-[#2c221d]">
                  {video.category}
                </span>
              )}
              {video.hasOriginalAudio && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--surface-sage)] text-[var(--fg-strong)] border border-[var(--hairline)]">
                  Original Audio
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--hairline)] tabular-nums">
                <Clock size={11} className="text-[var(--highlight-deep)]" aria-hidden="true" />
                {formatDuration(duration || video.duration)}
              </span>
            </div>

            <h1 className="text-[20px] sm:text-[24px] font-extrabold tracking-[-0.02em] leading-snug text-[var(--fg-strong)] text-balance">
              {video.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[var(--hairline)]">
            <div className="flex items-center gap-4 text-[13px] text-[var(--fg-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Eye size={15} aria-hidden="true" />
                {formatViews(video.view ?? video.views ?? 0)} views
              </span>
              <span>{timeAgo(video.createdAt)}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLike}
                aria-pressed={liked}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-semibold border transition-colors cursor-pointer ${
                  liked
                    ? 'bg-[var(--highlight)] border-[var(--highlight-deep)] text-[#2c221d]'
                    : 'bg-[var(--surface)] border-[var(--hairline)] text-[var(--fg)] hover:bg-[var(--surface-sage)]'
                }`}
              >
                <ThumbsUp size={15} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
                <span className="tabular-nums">{formatViews(likeCount)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href)
                  toast.success('Video link copied')
                }}
                className="btn-studio-outline !py-2 !px-4 text-[13px]"
              >
                <Share2 size={14} aria-hidden="true" />
                Share
              </button>
            </div>
          </div>

          <ScrollReveal>
            <div className="studio-panel p-4 flex flex-wrap items-center justify-between gap-4 mb-4">
              <Link
                to={`/channel/${video.owner?.username || 'creator'}`}
                className="flex items-center gap-3 no-underline text-inherit min-w-0"
              >
                <img
                  src={video.owner?.avatar || 'https://i.pravatar.cc/150?img=3'}
                  alt={video.owner?.fullName || 'Creator'}
                  width={44}
                  height={44}
                  className="w-11 h-11 rounded-full object-cover border border-[var(--terracotta)] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-[var(--fg-strong)] truncate">
                    {video.owner?.fullName || 'Creator'}
                  </p>
                  <p className="text-[13px] text-[var(--fg-muted)] truncate tabular-nums">
                    @{video.owner?.username} · {formatSubscriberCount(subscriberCount)} subscribers
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleSubscribe}
                disabled={subscribing}
                aria-pressed={subscribed}
                className={
                  subscribed
                    ? 'btn-studio-outline !py-2 !px-5 text-[13px] !border-[var(--highlight-deep)] !bg-[var(--surface-sage)] !text-[var(--fg-strong)]'
                    : 'btn-studio !py-2 !px-5 text-[13px]'
                }
              >
                {subscribed ? <Check size={14} aria-hidden="true" /> : <Bell size={14} aria-hidden="true" />}
                {subscribed ? 'Subscribed' : 'Subscribe'}
              </button>
            </div>
          </ScrollReveal>

          {video.description && (
            <ScrollReveal delay={60}>
              <div className="studio-panel p-4 mb-6">
                <p className="text-[14px] leading-relaxed text-[var(--fg-muted)] break-words">
                  {video.description}
                </p>
              </div>
            </ScrollReveal>
          )}

          <ScrollReveal delay={100}>
            <section className="studio-panel p-5" aria-label="Comments">
              <h2 className="text-[16px] font-bold text-[var(--fg-strong)] flex items-center gap-2 mb-4">
                <MessageSquare size={17} className="text-[var(--highlight-deep)]" aria-hidden="true" />
                Comments ({comments.length})
              </h2>

              <form onSubmit={handleAddComment} className="flex gap-2.5 mb-5">
                <input
                  type="text"
                  aria-label="Add a comment"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment to this video…"
                  className="input-studio"
                />
                <button
                  type="submit"
                  disabled={postingComment}
                  className="btn-studio !px-4 shrink-0"
                  aria-label="Post comment"
                >
                  <Send size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">Post</span>
                </button>
              </form>

              <div className="space-y-4">
                {comments.map((c) => (
                  <div key={c._id} className="flex gap-3 pt-3 border-t border-[var(--hairline)] first:border-t-0 first:pt-0">
                    <img
                      src={c.owner?.avatar || 'https://i.pravatar.cc/150?img=11'}
                      alt={c.owner?.fullName || 'Commenter'}
                      width={34}
                      height={34}
                      loading="lazy"
                      className="w-[34px] h-[34px] rounded-full object-cover shrink-0 border border-[var(--hairline)]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[12px]">
                        <span className="font-semibold text-[var(--fg-strong)]">
                          {c.owner?.fullName || c.owner?.username || 'User'}
                        </span>
                        <span className="text-[var(--fg-subtle)]">{timeAgo(c.createdAt)}</span>
                      </div>
                      <p className="text-[14px] text-[var(--fg-muted)] mt-1 break-words leading-relaxed">
                        {c.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </ScrollReveal>
        </div>

        {/* Right: Suggested Up Next */}
        <aside aria-label="Up Next videos">
          <h2 className="text-[15px] font-bold text-[var(--fg-strong)] mb-3">Up Next</h2>
          <div className="flex flex-col gap-3">
            {suggestedVideos.map((v, idx) => (
              <ScrollReveal key={v._id} delay={idx * 50}>
                <Link
                  to={`/video/${v._id}`}
                  className="studio-card p-2.5 flex gap-3 no-underline text-inherit group"
                >
                  <div className="relative w-[132px] aspect-video rounded-lg overflow-hidden bg-[var(--stage)] shrink-0">
                    <img
                      src={v.thumbnail}
                      alt={v.title}
                      width={132}
                      height={74}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-full bg-[#1c1511]/88 border border-white/15 text-[#f8f4e6] font-mono text-[10px] font-semibold backdrop-blur-md tabular-nums">
                      {formatDuration(v.duration)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[13px] font-bold text-[var(--fg-strong)] line-clamp-2 leading-snug mb-1">
                      {v.title}
                    </h3>
                    <p className="text-[11px] text-[var(--fg-muted)] truncate">{v.owner?.fullName}</p>
                    <p className="text-[11px] text-[var(--fg-subtle)] tabular-nums">
                      {formatViews(v.view)} views
                    </p>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}

export default VideoPlayer
