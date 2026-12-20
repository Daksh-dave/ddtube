import api from '../api/axios'

const DEMO_SUBSCRIPTIONS_KEY = 'ddtube_demo_subscriptions'
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i

export const isObjectId = (id) => Boolean(id && OBJECT_ID_REGEX.test(String(id)))

const exactCountFormatter = new Intl.NumberFormat('en')

/**
 * Format subscriber counts with exact grouping so +1 / -1 increments remain visible.
 */
export const formatSubscriberCount = (count) => {
  const safe = Math.max(0, Number(count) || 0)
  return exactCountFormatter.format(safe)
}

const readDemoMap = () => {
  try {
    const raw = localStorage.getItem(DEMO_SUBSCRIPTIONS_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

const writeDemoMap = (map) => {
  try {
    localStorage.setItem(DEMO_SUBSCRIPTIONS_KEY, JSON.stringify(map))
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export const getDemoSubscriptionState = (channelKey, baseCount = 0) => {
  const safeBase = Math.max(0, Number(baseCount) || 0)
  if (!channelKey) return { isSubscribed: false, subscribersCount: safeBase }
  const map = readDemoMap()
  const isSubscribed = Boolean(map[String(channelKey)])
  return {
    isSubscribed,
    subscribersCount: isSubscribed ? safeBase + 1 : safeBase,
  }
}

/**
 * Toggle subscription on a backend channel or persist a demo channel locally.
 */
export const toggleChannelSubscription = async ({
  channelId,
  demoKey,
  currentlySubscribed,
  currentCount,
}) => {
  if (isObjectId(channelId)) {
    const res = await api.patch(`/subscriptions/${channelId}/togglesubscription`)
    const payload = res.data?.data || {}
    const nextSubscribed =
      typeof payload.isSubscribed === 'boolean' ? payload.isSubscribed : !currentlySubscribed
    const fallbackCount = Math.max(
      0,
      (Number(currentCount) || 0) + (nextSubscribed ? 1 : -1)
    )
    const nextCount =
      typeof payload.subscribersCount === 'number' ? payload.subscribersCount : fallbackCount
    return { isSubscribed: nextSubscribed, subscribersCount: nextCount }
  }

  const nextSubscribed = !currentlySubscribed
  const map = readDemoMap()
  if (demoKey) {
    if (nextSubscribed) {
      map[String(demoKey)] = true
    } else {
      delete map[String(demoKey)]
    }
    writeDemoMap(map)
  }
  const nextCount = Math.max(
    0,
    (Number(currentCount) || 0) + (nextSubscribed ? 1 : -1)
  )
  return { isSubscribed: nextSubscribed, subscribersCount: nextCount }
}
