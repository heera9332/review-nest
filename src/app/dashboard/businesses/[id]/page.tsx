import { redirect } from 'next/navigation'

export default async function BusinessIdRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/dashboard/businesses/${id}/edit`)
}
