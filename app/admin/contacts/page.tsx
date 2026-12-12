import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import { ArrowLeft, MapPin, Save } from 'lucide-react'

function formValue(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

function isGoogleMapsEmbedUrl(value: string) {
  if (!value) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:'
      && ['google.com', 'www.google.com'].includes(url.hostname)
      && url.pathname.startsWith('/maps/embed')
  } catch {
    return false
  }
}

async function updateContacts(formData: FormData) {
  'use server'
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify admin before updating contacts:', authError)
    redirect('/admin/contacts?status=error')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load admin profile before updating contacts:', profileError)
    redirect('/admin/contacts?status=error')
  }
  if (!profile?.tenant_id) redirect('/admin')

  const phone = formValue(formData, 'phone')
  const whatsapp = formValue(formData, 'whatsapp')
  const city = formValue(formData, 'city')
  const address = formValue(formData, 'address')
  const mapUrl = formValue(formData, 'google_maps_embed_url')
  if (!isGoogleMapsEmbedUrl(mapUrl)) redirect('/admin/contacts?status=invalid-map')

  const { data: venue, error: venueError } = await supabase
    .from('venues')
    .select('id')
    .eq('tenant_id', profile.tenant_id)
    .single()

  if (venueError || !venue) {
    console.error('Failed to load venue before updating contacts:', venueError)
    redirect('/admin/contacts?status=error')
  }

  const { error: updateError } = await supabase
    .from('venues')
    .update({
      phone,
      whatsapp,
      city,
      address,
      google_maps_embed_url: mapUrl || null,
    })
    .eq('id', venue.id)
    .eq('tenant_id', profile.tenant_id)

  if (updateError) {
    console.error('Failed to update venue contact details:', updateError)
    redirect('/admin/contacts?status=error')
  }

  revalidatePath('/admin/contacts')
  revalidatePath('/', 'layout')
  redirect('/admin/contacts?status=saved')
}

const statusMessages: Record<string, { message: string; error?: boolean }> = {
  saved: { message: 'Contacts and location saved successfully.' },
  'invalid-map': { message: 'Enter a Google Maps embed URL from Share → Embed a map.', error: true },
  error: { message: 'Contacts and location could not be saved. Please try again.', error: true },
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const search = await searchParams
  const status = typeof search.status === 'string' ? statusMessages[search.status] : undefined
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify user before loading contacts:', authError)
    redirect('/admin/login')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load admin profile for contacts:', profileError)
    redirect('/admin')
  }
  if (!profile?.tenant_id) redirect('/admin')

  const { data: venue, error: venueError } = await supabase
    .from('venues')
    .select('phone, whatsapp, city, address, google_maps_embed_url')
    .eq('tenant_id', profile.tenant_id)
    .single()

  if (venueError) {
    console.error('Failed to load venue contact details:', venueError)
    redirect('/admin?status=error')
  }

  return (
    <main className="min-h-screen bg-gray-50 p-5 text-gray-900 sm:p-8">
      <div className="mx-auto max-w-2xl rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-8 flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-3">
            <MapPin className="h-6 w-6 text-green-700" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Contacts & Location</h1>
          </div>
          <Link href="/admin" className="inline-flex items-center gap-2 font-medium text-gray-500 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
        </div>

        {status && (
          <p
            role={status.error ? 'alert' : 'status'}
            className={`mb-6 rounded-md border p-4 ${status.error ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-700'}`}
          >
            {status.message}
          </p>
        )}

        <form action={updateContacts} className="space-y-5">
          <div>
            <label htmlFor="phone" className="mb-1 block text-sm font-medium text-gray-700">Phone Number</label>
            <input id="phone" name="phone" type="tel" defaultValue={venue?.phone || ''} placeholder="e.g. +260970000000" className="w-full rounded-md border border-gray-300 px-4 py-2" />
          </div>
          <div>
            <label htmlFor="whatsapp" className="mb-1 block text-sm font-medium text-gray-700">WhatsApp Number</label>
            <input id="whatsapp" name="whatsapp" type="tel" defaultValue={venue?.whatsapp || ''} placeholder="e.g. 260970000000" className="w-full rounded-md border border-gray-300 px-4 py-2" />
            <p className="mt-1 text-xs text-gray-500">Include country code, without spaces or +.</p>
          </div>
          <div>
            <label htmlFor="city" className="mb-1 block text-sm font-medium text-gray-700">City or Town</label>
            <input id="city" name="city" defaultValue={venue?.city || ''} placeholder="e.g. Ndola" className="w-full rounded-md border border-gray-300 px-4 py-2" />
            <p className="mt-1 text-xs text-gray-500">Shown on your public garden page and in the main garden directory.</p>
          </div>
          <div>
            <label htmlFor="address" className="mb-1 block text-sm font-medium text-gray-700">Garden Address</label>
            <textarea id="address" name="address" rows={3} defaultValue={venue?.address || ''} placeholder="Street, area, city" className="w-full rounded-md border border-gray-300 px-4 py-2" />
          </div>
          <div>
            <label htmlFor="google_maps_embed_url" className="mb-1 block text-sm font-medium text-gray-700">Google Maps Embed URL</label>
            <input
              id="google_maps_embed_url"
              name="google_maps_embed_url"
              type="url"
              defaultValue={venue?.google_maps_embed_url || ''}
              placeholder="https://www.google.com/maps/embed?pb=..."
              className="w-full rounded-md border border-gray-300 px-4 py-2"
            />
            <p className="mt-1 text-xs text-gray-500">
              In Google Maps, choose Share → Embed a map → Copy HTML, then paste only the URL inside the iframe&apos;s src attribute.
            </p>
          </div>
          <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-3 font-bold text-white transition-colors hover:bg-green-700">
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Save Contacts & Location</span>
          </button>
        </form>
      </div>
    </main>
  )
}
