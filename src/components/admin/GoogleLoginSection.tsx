import type { ServerProps } from 'payload'
import React from 'react'
import { getGoogleErrorMessage } from '@/lib/google-auth'
import { isGoogleOAuthConfigured, resolveSafeOAuthRedirect } from '@/services/googleOAuthService'
import { GoogleLoginButton } from './GoogleLoginButton'

type GoogleLoginSectionProps = ServerProps & {
  searchParams?: {
    [key: string]: string | string[] | undefined
  }
}

export async function GoogleLoginSection(
  props: GoogleLoginSectionProps,
): Promise<React.ReactElement | null> {
  if (!isGoogleOAuthConfigured()) {
    return null
  }

  const adminRoute = props.payload?.config?.routes?.admin || '/admin'
  const rawRedirect = props.searchParams?.redirect
  const redirectParam = Array.isArray(rawRedirect) ? rawRedirect[0] : rawRedirect
  const redirectTo = resolveSafeOAuthRedirect(redirectParam, adminRoute)

  const rawError = props.searchParams?.googleError
  const errorCode = Array.isArray(rawError) ? rawError[0] : rawError
  const errorMessage = getGoogleErrorMessage(errorCode)

  return <GoogleLoginButton errorMessage={errorMessage} redirectTo={redirectTo} />
}
