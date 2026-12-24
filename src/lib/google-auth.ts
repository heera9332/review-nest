export const GOOGLE_AUTH_MESSAGES: Record<string, { type: 'error' | 'success'; text: string }> = {
  connected: {
    type: 'success',
    text: 'Your Google account has been connected. You can now sign in with Google or email and password.',
  },
  account_not_found: {
    type: 'error',
    text: 'No active ReviewNest account matches this Google account. Sign in with your email and password and connect Google in Account Settings, or sign up on the main login page.',
  },
  account_blocked: {
    type: 'error',
    text: 'Your account has been blocked. Please contact support for assistance.',
  },
  account_inactive: {
    type: 'error',
    text: 'Your account is pending or inactive. Please contact support for assistance.',
  },
  account_locked: {
    type: 'error',
    text: 'Your account is temporarily locked. Please try again later.',
  },
  already_linked: {
    type: 'error',
    text: 'This Google account is already connected to another user.',
  },
  google_account_mismatch: {
    type: 'error',
    text: 'This user account is linked to a different Google account. Sign in with the connected Google account or email and password.',
  },
  google_email_unverified: {
    type: 'error',
    text: 'Your Google account email address must be verified before continuing.',
  },
  oauth_denied: {
    type: 'error',
    text: 'Google sign-in was cancelled.',
  },
  invalid_state: {
    type: 'error',
    text: 'Your Google sign-in session expired or was invalid. Please try again.',
  },
  not_configured: {
    type: 'error',
    text: 'Google sign-in is not configured on the server.',
  },
  unauthorized: {
    type: 'error',
    text: 'Please sign in first before connecting a Google account.',
  },
  oauth_failed: {
    type: 'error',
    text: 'Unable to complete Google sign-in. Please try again.',
  },
}

/**
 * Returns a human-readable message for a Google OAuth error code.
 */
export function getGoogleErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null
  return GOOGLE_AUTH_MESSAGES[code]?.text || GOOGLE_AUTH_MESSAGES.oauth_failed.text
}
