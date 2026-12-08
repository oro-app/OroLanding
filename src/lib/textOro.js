import { CREATOR_REFERRALS } from './creatorReferrals.js'

export const ORO_TEXT_NUMBER = '+14155137211'
export const ORO_TEXT_NUMBER_DISPLAY = '+1 (415) 513-7211'
export const ORO_FIRST_MESSAGE = 'hey oro, let\'s get started!'

export function getOroStarterText(creatorReferral) {
  return CREATOR_REFERRALS.includes(creatorReferral)
    ? `${ORO_FIRST_MESSAGE} ref ${creatorReferral.toUpperCase()}`
    : ORO_FIRST_MESSAGE
}

export function getOroTextLink(userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent, creatorReferral) {
  const apple = /iPhone|iPad|iPod|Macintosh/.test(userAgent)
  return `sms:${ORO_TEXT_NUMBER}${apple ? '&' : '?'}body=${encodeURIComponent(getOroStarterText(creatorReferral))}`
}

export function isMobileMessagingDevice() {
  if (typeof navigator === 'undefined') return false
  if (navigator.userAgentData?.mobile) return true
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
}
