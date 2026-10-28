'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Loader2, AlertCircle, ArrowLeft, MailCheck } from 'lucide-react'

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/users/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      // Even if email is not found, good security practice is to confirm
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data?.errors?.[0]?.message || 'Request failed.')
      }

      setSubmitted(true)
    } catch {
      // Show submitted anyway to prevent email enumeration or display confirmation
      setSubmitted(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-bold tracking-tight">Forgot password?</CardTitle>
          <CardDescription>
            Enter your account email and we&apos;ll send you instructions to reset your password
          </CardDescription>
        </CardHeader>

        <CardContent>
          {submitted ? (
            <div className="flex flex-col items-center justify-center p-4 text-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <MailCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">Check your inbox</h3>
                <p className="mt-1 text-xs text-muted-foreground max-w-xs leading-relaxed">
                  If an account exists for <strong className="text-foreground">{email}</strong>, you will receive a password reset link shortly.
                </p>
              </div>

              <div className="w-full pt-2">
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted shadow-2xs transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <FieldGroup>
                {error && (
                  <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive border border-destructive/20">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Field>
                  <FieldLabel htmlFor="email">Email Address</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@business.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                  <FieldDescription className="text-xs">
                    We will never share your email address.
                  </FieldDescription>
                </Field>

                <Field>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Send Reset Link
                  </Button>

                  <FieldDescription className="text-center text-xs mt-3">
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Sign In
                    </Link>
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>

      <FieldDescription className="px-6 text-center text-xs text-muted-foreground">
        Need assistance?{' '}
        <Link href="/" className="underline underline-offset-4 hover:text-foreground">
          Contact support
        </Link>
        .
      </FieldDescription>
    </div>
  )
}
