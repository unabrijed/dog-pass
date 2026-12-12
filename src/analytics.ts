import type {BeforeSend} from '@vercel/analytics/react'

// Dog Pass is a single screen. Never forward pasted URL parameters or custom data.
export const pageViewOnly: BeforeSend = event => {
  if (event.type !== 'pageview') return null
  try {
    const url = new URL(event.url)
    if (url.protocol !== 'https:') return null
    return {type: 'pageview', url: url.origin + '/'}
  } catch {
    return null
  }
}
