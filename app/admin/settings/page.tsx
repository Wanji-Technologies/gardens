import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { revalidatePath } from 'next/cache'
import Image from 'next/image'
import { ArrowLeft, Save, Upload } from 'lucide-react'

// Server Action to save the data
async function updateProfile(formData: FormData) {
  'use server'
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return redirect('/admin/login')

  // Get the tenant_id securely from the database (never trust the client)
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) return

  const tagline = formData.get('tagline') as string
  const description = formData.get('description') as string
  const whatsapp = formData.get('whatsapp') as string
  const phone = formData.get('phone') as string

  // 1. Update site_settings (Tagline)
  await supabase
    .from('site_settings')
    .update({ tagline })
    .eq('tenant_id', profile.tenant_id)

  // 2. Update venues (Description, WhatsApp, Phone)
  await supabase
    .from('venues')
    .update({ description, whatsapp, phone })
    .eq('tenant_id', profile.tenant_id)

  // Force Next.js to clear the cache so the public page updates immediately
  revalidatePath('/', 'layout')
  redirect('/admin?success=true')
}

async function uploadMedia(formData: FormData) {
  'use server'
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify user before media upload:', authError)
    redirect('/admin/settings?upload=error')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load profile before media upload:', profileError)
    redirect('/admin/settings?upload=error')
  }
  if (!profile?.tenant_id) redirect('/admin/settings?upload=profile')

  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0) {
    redirect('/admin/settings?upload=invalid')
  }
  if (file.size > 8 * 1024 * 1024) {
    redirect('/admin/settings?upload=large')
  }

  const fileExtensions: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  }
  const extension = fileExtensions[file.type.toLowerCase()]
  if (!extension) redirect('/admin/settings?upload=invalid')

  const { data: venue, error: venueError } = await supabase
    .from('venues')
    .select('id')
    .eq('tenant_id', profile.tenant_id)
    .single()

  if (venueError || !venue) {
    console.error('Failed to load venue before media upload:', venueError)
    redirect('/admin/settings?upload=venue')
  }

  const filePath = `${profile.tenant_id}/${Date.now()}-${crypto.randomUUID()}.${extension}`
  const { error: uploadError } = await supabase.storage
    .from('tenant-media')
    .upload(filePath, file, { contentType: file.type, upsert: false })

  if (uploadError) {
    console.error('Failed to upload media file:', uploadError)
    redirect('/admin/settings?upload=error')
  }

  const { data: { publicUrl } } = supabase.storage
    .from('tenant-media')
    .getPublicUrl(filePath)

  const { error: insertError } = await supabase.from('media').insert({
    tenant_id: profile.tenant_id,
    venue_id: venue.id,
    kind: 'image',
    storage_path: filePath,
    url: publicUrl,
    caption: file.name,
  })

  if (insertError) {
    console.error('Failed to save media record:', insertError)
    const { error: cleanupError } = await supabase.storage
      .from('tenant-media')
      .remove([filePath])
    if (cleanupError) {
      console.error('Failed to remove uploaded file after media record failure:', cleanupError)
    }
    redirect('/admin/settings?upload=error')
  }

  revalidatePath('/admin/settings')
  revalidatePath('/', 'layout')
  redirect('/admin/settings?upload=success')
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const search = await searchParams
  const uploadStatus = typeof search.upload === 'string' ? search.upload : undefined
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (!profile?.tenant_id) redirect('/admin')

  // Fetch current data to pre-fill the form
  const { data: venue } = await supabase
    .from('venues')
    .select('*')
    .eq('tenant_id', profile?.tenant_id)
    .single()

  const { data: settings } = await supabase
    .from('site_settings')
    .select('*')
    .eq('tenant_id', profile?.tenant_id)
    .single()

  const { data: media, error: mediaError } = await supabase
    .from('media')
    .select('id, url, caption')
    .eq('tenant_id', profile.tenant_id)
    .eq('kind', 'image')
    .order('created_at', { ascending: false })

  if (mediaError) console.error('Failed to load gallery media:', mediaError)

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex justify-between items-center mb-8 border-b pb-4">
          <h1 className="text-2xl font-bold">Edit Profile</h1>
          <Link href="/admin" className="text-gray-500 hover:text-gray-900 font-medium inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
        </div>

        {uploadStatus === 'success' && (
          <p role="status" className="mb-6 rounded-md border border-green-200 bg-green-50 p-4 text-green-700">
            Photo uploaded successfully.
          </p>
        )}
        {uploadStatus && uploadStatus !== 'success' && (
          <p role="alert" className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-red-700">
            {uploadStatus === 'invalid'
              ? 'Choose a JPEG, PNG, WebP, or GIF image to upload.'
              : uploadStatus === 'large'
                ? 'The image must be 8 MB or smaller.'
                : uploadStatus === 'profile'
                  ? 'Your account is not linked to a garden.'
                  : uploadStatus === 'venue'
                    ? 'A venue must be linked to your garden before uploading photos.'
                    : 'The photo could not be uploaded. Please try again.'}
          </p>
        )}

        <form action={updateProfile} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tagline</label>
            <input 
              name="tagline" 
              defaultValue={settings?.tagline || ''} 
              placeholder="A short, catchy phrase for your garden"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 text-gray-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea 
              name="description" 
              defaultValue={venue?.description || ''} 
              rows={4}
              placeholder="Tell visitors about your garden..."
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 text-gray-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number</label>
              <input 
                name="whatsapp" 
                defaultValue={venue?.whatsapp || ''} 
                placeholder="e.g. 260970000000"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 text-gray-900"
              />
              <p className="text-xs text-gray-500 mt-1">Include country code, no spaces or +</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input 
                name="phone" 
                defaultValue={venue?.phone || ''} 
                placeholder="e.g. +260970000000"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 text-gray-900"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100">
            <button 
              type="submit" 
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-md transition-colors"
            >
              <span className="inline-flex items-center justify-center gap-2">
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Save Changes</span>
              </span>
            </button>
          </div>
        </form>

        <div className="mt-12 border-t border-gray-200 pt-8">
          <h2 className="mb-4 text-xl font-bold">Gallery Photos</h2>

          <form action={uploadMedia} className="mb-6 flex items-end gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <div className="flex-1">
              <label htmlFor="file" className="mb-1 block text-sm font-medium text-gray-700">Upload New Photo</label>
              <input
                id="file"
                type="file"
                name="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                required
                className="w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700 hover:file:bg-green-100"
              />
              <p className="mt-1 text-xs text-gray-500">JPEG, PNG, WebP, or GIF; up to 8 MB.</p>
            </div>
            <button type="submit" className="rounded-md bg-gray-900 px-4 py-2 font-medium text-white hover:bg-gray-800 inline-flex items-center gap-2">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload</span>
            </button>
          </form>

          {mediaError ? (
            <p className="text-sm text-red-600">Gallery photos could not be loaded. Please refresh the page.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {media?.map((item) => (
                <div key={item.id} className="relative aspect-square overflow-hidden rounded-lg border border-gray-200">
                  <Image
                    src={item.url}
                    alt={item.caption || 'Gallery image'}
                    fill
                    sizes="(min-width: 768px) 160px, 50vw"
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ))}
              {media?.length === 0 && (
                <p className="col-span-4 text-sm text-gray-500">No photos uploaded yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}