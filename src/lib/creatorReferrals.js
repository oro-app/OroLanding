export const CREATOR_REFERRALS = Object.freeze(['mikayla', 'rehan', 'rohan'])

export function creatorReferralPath(creator) {
  return CREATOR_REFERRALS.includes(creator) ? `/r/${creator}` : null
}

export function creatorReferralFromPath(pathname) {
  const match = pathname.match(/^\/r\/([a-z]+)(?:\/index\.html|\/)?$/)
  return creatorReferralPath(match?.[1]) ? match[1] : null
}
