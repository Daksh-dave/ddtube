import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Play, Volume2, VolumeX, Tv, ArrowRight, RotateCw } from 'lucide-react'
import { formatDuration, formatViews } from './VideoCard'
import { resolveStreamUrl, syncMediaAudio } from '../utils/videoPlayback'
import { usePlayback } from '../context/PlaybackContext'

const TV_AUDIO_ID = 'retro-tv'

const RetroTelevision = ({ videos = [] }) => {
  const channels = videos.slice(0, 6)
  const { activeAudioId, claimAudio, releaseAudio } = usePlayback()

  const [channelIdx, setChannelIdx] = useState(0)
  const [isSwitching, setIsSwitching] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [powerOnDone, setPowerOnDone] = useState(false)

  const switchTimerRef = useRef(null)
  const videoRefs = useRef([])
  const audioRef = useRef(null)

  const safeChannelIdx = channels.length > 0 ? channelIdx % channels.length : 0
  const activeVideo = channels[safeChannelIdx]
  const hasPairedAudio = Boolean(activeVideo?.audioUrl)
  const isAudioLive = !isMuted && activeAudioId === TV_AUDIO_ID

  useEffect(() => {
    const t = window.setTimeout(() => setPowerOnDone(true), 550)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current)
      releaseAudio(TV_AUDIO_ID)
    }
  }, [releaseAudio])

  useEffect(() => {
    videoRefs.current.forEach((el, idx) => {
      if (!el) return
      if (idx === safeChannelIdx) {
        if (el.paused) {
          el.play().catch(() => {})
        }
      } else {
        el.muted = true
        if (!el.paused) {
          el.pause()
        }
      }
    })

    syncMediaAudio({
      videoEl: videoRefs.current[safeChannelIdx],
      audioEl: audioRef.current,
      hasPairedAudio,
      shouldPlayAudio: isAudioLive,
    })
  }, [safeChannelIdx, channels.length, hasPairedAudio, isAudioLive, activeVideo?.audioUrl])

  if (channels.length === 0) return null

  const selectChannel = (nextIdx) => {
    const normalized = ((nextIdx % channels.length) + channels.length) % channels.length
    if (normalized === safeChannelIdx) return
    setIsSwitching(true)
    setChannelIdx(normalized)
    if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current)
    switchTimerRef.current = window.setTimeout(() => {
      setIsSwitching(false)
    }, 320)
  }

  const handleToggleMute = () => {
    const nextWantSound = !isAudioLive
    const activeEl = videoRefs.current[safeChannelIdx]

    if (nextWantSound) {
      claimAudio(TV_AUDIO_ID)
      setIsMuted(false)
      if (activeEl && activeEl.paused) {
        activeEl.play().catch(() => {})
      }
      syncMediaAudio({
        videoEl: activeEl,
        audioEl: audioRef.current,
        hasPairedAudio,
        shouldPlayAudio: true,
      })
    } else {
      setIsMuted(true)
      releaseAudio(TV_AUDIO_ID)
      syncMediaAudio({
        videoEl: activeEl,
        audioEl: audioRef.current,
        hasPairedAudio,
        shouldPlayAudio: false,
      })
    }
  }

  return (
    <div className="relative mx-auto w-full max-w-[680px] select-none">
      {activeVideo?.audioUrl && (
        <audio
          ref={audioRef}
          key={activeVideo.audioUrl}
          src={activeVideo.audioUrl}
          loop
          preload="auto"
          muted={!isAudioLive}
        />
      )}

      {/* Rabbit-Ear V-Antennas */}
      <div className="relative flex justify-center items-end h-10 sm:h-12 -mb-1 pointer-events-none" aria-hidden="true">
        <div className="relative flex items-end justify-center">
          {/* Left antenna */}
          <div className="origin-bottom -rotate-[28deg] mr-3 crt-antenna-left">
            <div className="w-[3px] h-11 sm:h-14 rounded-full bg-gradient-to-t from-[#6c584c] via-[#d4cab0] to-[#f8f4e6]" />
            <span className="block w-2.5 h-2.5 -ml-[3.5px] -mt-[46px] sm:-mt-[58px] rounded-full bg-[#adc178] shadow-[0_0_10px_#adc178]" />
          </div>
          {/* Center antenna dome */}
          <div className="w-10 h-3.5 rounded-t-full bg-[#3a2c24] border border-[#a98467]/50" />
          {/* Right antenna */}
          <div className="origin-bottom rotate-[28deg] ml-3 crt-antenna-right">
            <div className="w-[3px] h-11 sm:h-14 rounded-full bg-gradient-to-t from-[#6c584c] via-[#d4cab0] to-[#f8f4e6]" />
            <span className="block w-2.5 h-2.5 -ml-[3.5px] -mt-[46px] sm:-mt-[58px] rounded-full bg-[#a98467] shadow-[0_0_8px_#a98467]" />
          </div>
        </div>
      </div>

      {/* Vintage Wooden & Bakelite TV Cabinet */}
      <div
        className="relative rounded-[28px] sm:rounded-[34px] p-3.5 sm:p-5 border-2 border-[#a98467]/55"
        style={{
          background:
            'linear-gradient(150deg, #5b4437 0%, #3b2b22 46%, #291e18 100%)',
          boxShadow:
            '0 28px 60px -14px rgba(44, 34, 29, 0.55), inset 0 2px 2px rgba(248, 244, 230, 0.22), inset 0 -4px 12px rgba(0, 0, 0, 0.45)',
        }}
      >
        {/* Subtle inner brass pinstripe */}
        <div className="rounded-[22px] sm:rounded-[26px] border border-[#dde5b6]/15 p-2 sm:p-3 bg-[#1c1511]/90">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch">
            {/* Curved CRT Screen Glass */}
            <div className="relative flex-1 aspect-video rounded-[20px] sm:rounded-[24px] bg-black overflow-hidden border-[3px] border-[#0e0b09] shadow-[inset_0_0_28px_rgba(0,0,0,0.95)] group">
              {channels.map((ch, idx) => {
                const isActive = idx === safeChannelIdx
                const chUrl = resolveStreamUrl(ch, '720p')
                return (
                  <video
                    key={ch._id}
                    ref={(el) => {
                      videoRefs.current[idx] = el
                    }}
                    src={chUrl}
                    poster={ch.thumbnail}
                    autoPlay={isActive}
                    muted={!isActive || hasPairedAudio || !isAudioLive}
                    loop
                    playsInline
                    preload={isActive ? 'auto' : 'metadata'}
                    aria-hidden={!isActive}
                    onCanPlay={(e) => {
                      if (isActive && e.currentTarget.paused) {
                        e.currentTarget.play().catch(() => {})
                      }
                    }}
                    onEnded={(e) => {
                      if (!isActive) return
                      e.currentTarget.currentTime = 0
                      e.currentTarget.play().catch(() => {})
                    }}
                    onPause={(e) => {
                      if (!isActive) return
                      const el = e.currentTarget
                      if (document.visibilityState === 'visible' && el.isConnected) {
                        window.requestAnimationFrame(() => el.play().catch(() => {}))
                      }
                    }}
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${
                      isActive ? 'opacity-100 z-[1]' : 'opacity-0 pointer-events-none z-0'
                    } ${powerOnDone ? 'crt-screen-live' : 'crt-power-on'} ${
                      isActive && isSwitching ? 'scale-105 blur-[2px] brightness-150' : 'scale-100'
                    }`}
                  />
                )
              })}

              {/* Warm phosphor CRT color & vignette */}
              <div
                aria-hidden="true"
                className="absolute inset-0 z-[2] pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at center, transparent 58%, rgba(16, 12, 9, 0.72) 100%)',
                }}
              />

              {/* CRT Scanlines */}
              <div
                aria-hidden="true"
                className="absolute inset-0 z-[3] pointer-events-none crt-scanlines opacity-40"
              />

              {/* Rolling CRT Phosphor Sweep Bar */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 h-10 z-[4] pointer-events-none crt-sweep-bar"
              />

              {/* Curved glass glare highlight */}
              <div
                aria-hidden="true"
                className="absolute inset-0 z-[5] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.03) 26%, transparent 48%)',
                }}
              />

              {/* Channel Switch Static Snow Flash */}
              {isSwitching && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none crt-static-flash z-20"
                />
              )}

              {/* Retro OSD Channel Tag (Top Left & Top Right) */}
              <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#120e0b]/80 border border-[#adc178]/40 text-[#adc178] font-mono text-[11px] font-bold tracking-wider backdrop-blur-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#adc178] animate-pulse" />
                  CH 0{safeChannelIdx + 1} · {(activeVideo.category || 'LIVE').toUpperCase()}
                </span>

                <span className="px-2 py-0.5 rounded-md bg-[#120e0b]/75 text-[#f0ead2] font-mono text-[10px] tabular-nums">
                  {formatDuration(activeVideo.duration)}
                </span>
              </div>

              {/* Bottom CRT Program Bar */}
              <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-4 bg-gradient-to-t from-[#120d0a]/95 via-[#120d0a]/65 to-transparent flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.08em] text-[#adc178] mb-0.5 truncate">
                    @{activeVideo.owner?.username} · {formatViews(activeVideo.view ?? activeVideo.views ?? 0)} views
                  </p>
                  <h2 className="text-[13px] sm:text-[15px] font-bold text-[#f8f4e6] truncate">
                    {activeVideo.title}
                  </h2>
                </div>

                <Link
                  to={`/video/${activeVideo._id}`}
                  aria-label={`Watch ${activeVideo.title}`}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#adc178] hover:bg-[#c0d291] text-[#2c221d] text-[12px] font-bold no-underline shadow-md transition-transform hover:scale-105"
                >
                  <Play size={12} fill="currentColor" aria-hidden="true" />
                  <span>Watch</span>
                </Link>
              </div>
            </div>

            {/* Vintage Control Panel (Right column on sm+, bottom strip on mobile) */}
            <div className="relative z-20 sm:w-[118px] shrink-0 rounded-[16px] bg-[#2a201a] border border-[#a98467]/30 p-2.5 sm:p-3 flex sm:flex-col items-center justify-between gap-3">
              {/* Brand Plate + Power LED */}
              <div className="flex sm:flex-col items-center gap-2 sm:gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-[#adc178] shadow-[0_0_8px_#adc178]"
                  />
                  <span className="text-[9px] font-mono font-bold tracking-[0.18em] text-[#dde5b6] uppercase">
                    DD-CRT
                  </span>
                </div>
              </div>

              {/* Rotary Dials */}
              <div className="flex sm:flex-col items-center gap-3 sm:gap-4">
                {/* Channel Rotary Dial */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => selectChannel(safeChannelIdx + 1)}
                    aria-label="Turn channel dial to next video"
                    title="Click to switch TV channel"
                    className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-[#a98467]/70 bg-gradient-to-br from-[#4d3b30] to-[#1e1713] shadow-[0_6px_14px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.2)] flex items-center justify-center cursor-pointer transition-transform duration-300 hover:border-[#adc178]"
                    style={{
                      transform: `rotate(${safeChannelIdx * 52}deg)`,
                    }}
                  >
                    <span className="w-1 h-4 rounded-full bg-[#adc178] -translate-y-2 shadow-[0_0_6px_rgba(173,193,120,0.7)]" />
                  </button>
                  <span className="text-[9px] font-mono uppercase tracking-[0.12em] text-[#d4cab0] flex items-center gap-1">
                    <RotateCw size={9} aria-hidden="true" />
                    CH 0{safeChannelIdx + 1}
                  </span>
                </div>

                {/* Audio Mute/Unmute Rotary Dial */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-pressed={isAudioLive}
                    aria-label={isAudioLive ? 'Mute television audio' : 'Unmute television audio'}
                    title={isAudioLive ? 'Mute TV' : 'Unmute TV'}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#a98467]/60 flex items-center justify-center cursor-pointer transition-all shadow-[0_4px_10px_rgba(0,0,0,0.5)] ${
                      isAudioLive
                        ? 'bg-[#adc178] text-[#1e1814] border-[#dde5b6]'
                        : 'bg-[#211914] text-[#d4cab0] hover:text-[#f8f4e6]'
                    }`}
                  >
                    {isAudioLive ? (
                      <Volume2 size={15} aria-hidden="true" />
                    ) : (
                      <VolumeX size={15} aria-hidden="true" />
                    )}
                  </button>
                  <span className="text-[9px] font-mono uppercase tracking-[0.12em] text-[#d4cab0]">
                    {isAudioLive ? 'Sound' : 'Muted'}
                  </span>
                </div>
              </div>

              {/* Louvered Speaker Grille */}
              <div className="hidden sm:flex flex-col gap-1.5 w-full px-1" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((slot) => (
                  <span
                    key={slot}
                    className="h-1 w-full rounded-full bg-[#120d0a] border-b border-white/10"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Channel Preset Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {channels.map((ch, idx) => {
              const active = idx === safeChannelIdx
              return (
                <button
                  key={ch._id}
                  type="button"
                  onClick={() => selectChannel(idx)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#adc178] text-[#2c221d] shadow-sm'
                      : 'bg-white/10 text-[#f0ead2]/80 hover:bg-white/20 hover:text-[#f8f4e6]'
                  }`}
                >
                  CH {idx + 1} · {ch.category || 'Clip'}
                </button>
              )
            })}
          </div>

          <Link
            to={`/video/${activeVideo._id}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#dde5b6] hover:text-[#adc178] no-underline"
          >
            <Tv size={12} aria-hidden="true" />
            <span>Open Full Player</span>
            <ArrowRight size={12} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Mid-Century Tapered TV Legs */}
      <div className="flex justify-between px-10 sm:px-16 pointer-events-none" aria-hidden="true">
        <div className="w-3 sm:w-3.5 h-5 sm:h-6 bg-gradient-to-b from-[#3b2b22] to-[#231914] -skew-x-12 rounded-b-md shadow-md" />
        <div className="w-3 sm:w-3.5 h-5 sm:h-6 bg-gradient-to-b from-[#3b2b22] to-[#231914] skew-x-12 rounded-b-md shadow-md" />
      </div>
    </div>
  )
}

export default RetroTelevision
