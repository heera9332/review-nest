import { redirect } from 'next/navigation'

export default async function BulkImportRedirectPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolved = searchParams ? await searchParams : {}
  const query = new URLSearchParams()

  Object.entries(resolved).forEach(([key, val]) => {
    if (typeof val === 'string') {
      query.set(key, val)
    }
  })

  const qs = query.toString()
  redirect(`/dashboard/bulk-reviews${qs ? `?${qs}` : ''}`)
}
