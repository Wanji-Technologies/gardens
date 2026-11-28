import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { revalidatePath } from 'next/cache'
import Image from 'next/image'
import { ArrowLeft, Save } from 'lucide-react'

const logoExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

function formValue(formData: FormData, name: string) {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

async function updateProfile(formData: FormData) {
  'use server'
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify admin before profile update:', authError)
    redirect('/admin/settings?status=error')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load admin profile before profile update:', profileError)
    redirect('/admin/settings?status=error')
  }
  if (!profile?.tenant_id) redirect('/admin')

  const tagline = formValue(formData, 'tagline')
  const description = formValue(formData, 'description')
  const fileValue = formData.get('logo')
  const logoFile = fileValue instanceof File && fileValue.size > 0 ? fileValue : null

  if (logoFile && logoFile.size > 8 * 1024 * 1024) {
    redirect('/admin/settings?status=logo-large')
  }
  const extension = logoFile ? logoExtensions[logoFile.type.toLowerCase()] : undefined
  if (logoFile && !extension) redirect('/admin/settings?status=logo-invalid')

  const { data: venue, error: venueError } = await supabase
    .from('venues')
    .select('id')
    .eq('tenant_id', profile.tenant_id)
    .single()

  if (venueError || !venue) {
    console.error('Failed to load venue before profile update:', venueError)
    redirect('/admin/settings?status=error')
  }

  const { data: settings, error: settingsError } = await supabase
    .from('site_settings')
    .select('logo_url, logo_path')
    .eq('tenant_id', profile.tenant_id)
    .limit(1)
    .maybeSingle()

  if (settingsError) {
    console.error('Failed to load site settings before profile update:', settingsError)
    redirect('/admin/settings?status=error')
  }

  let uploadedLogo: { path: string; url: string } | null = null
  if (logoFile && extension) {
    const path = `${profile.tenant_id}/logos/${crypto.randomUUID()}.${extension}`
    const { error: uploadError } = await supabase.storage
      .from('tenant-media')
      .upload(path, logoFile, { contentType: logoFile.type, upsert: false })

    if (uploadError) {
      console.error('Failed to upload garden logo:', uploadError)
      redirect('/admin/settings?status=error')
    }

    const { data: { publicUrl } } = supabase.storage
      .from('tenant-media')
      .getPublicUrl(path)
    uploadedLogo = { path, url: publicUrl }
  }

  const removeLogo = formData.get('remove_logo') === 'on' && !uploadedLogo
  const venueUpdate = await supabase
    .from('venues')
    .update({ description })
    .eq('id', venue.id)
    .eq('tenant_id', profile.tenant_id)

  if (venueUpdate.error) {
    console.error('Failed to update garden description:', venueUpdate.error)
    if (uploadedLogo) {
      const { error: cleanupError } = await supabase.storage.from('tenant-media').remove([uploadedLogo.path])
      if (cleanupError) console.error('Failed to clean up uploaded logo:', cleanupError)
    }
    redirect('/admin/settings?status=error')
  }

  const settingsValues = {
    tagline,
    logo_url: uploadedLogo?.url ?? (removeLogo ? null : settings?.logo_url ?? null),
    logo_path: uploadedLogo?.path ?? (removeLogo ? null : settings?.logo_path ?? null),
  }

  const settingsWrite = settings
    ? await supabase.from('site_settings').update(settingsValues).eq('tenant_id', profile.tenant_id)
    : await supabase.from('site_settings').insert({ ...settingsValues, tenant_id: profile.tenant_id })

  if (settingsWrite.error) {
    console.error('Failed to save garden profile settings:', settingsWrite.error)
    if (uploadedLogo) {
      const { error: cleanupError } = await supabase.storage.from('tenant-media').remove([uploadedLogo.path])
      if (cleanupError) console.error('Failed to clean up uploaded logo:', cleanupError)
    }
    redirect('/admin/settings?status=error')
  }

  if ((uploadedLogo || removeLogo) && settings?.logo_path) {
    const { error: removeError } = await supabase.storage
      .from('tenant-media')
      .remove([settings.logo_path])
    if (removeError) console.error('Failed to remove replaced garden logo:', removeError)
  }

  revalidatePath('/admin/settings')
  revalidatePath('/', 'layout')
  redirect('/admin/settings?status=saved')
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const search = await searchParams
  const statusMessages: Record<string, { message: string; error?: boolean }> = {
    saved: { message: 'Garden profile saved successfully.' },
    'logo-invalid': { message: 'Choose a JPEG, PNG, WebP, or GIF logo.', error: true },
    'logo-large': { message: 'The logo must be 8 MB or smaller.', error: true },
    error: { message: 'The garden profile could not be saved. Please try again.', error: true },
  }
  const status = typeof search.status === 'string' ? statusMessages[search.status] : undefined
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify user before loading garden profile:', authError)
    redirect('/admin/login')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load admin profile:', profileError)
    redirect('/admin')
  }
  if (!profile?.tenant_id) redirect('/admin')

  const { data: venue, error: venueError } = await supabase
    .from('venues')
    .select('id, description')
    .eq('tenant_id', profile.tenant_id)
    .maybeSingle()

  const { data: settings, error: settingsError } = await supabase
    .from('site_settings')
    .select('tagline, logo_url, logo_path')
    .eq('tenant_id', profile.tenant_id)
    .limit(1)
    .maybeSingle()

  if (venueError || settingsError) {
    console.error('Failed to load garden profile data:', venueError || settingsError)
    redirect('/admin/settings?status=error')
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex justify-between items-center mb-8 border-b pb-4">
          <h1 className="text-2xl font-bold">Garden Profile</h1>
          <Link href="/admin" className="text-gray-500 hover:text-gray-900 font-medium inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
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

        <form action={updateProfile} className="space-y-6">
          <div>
            <label htmlFor="tagline" className="mb-1 block text-sm font-medium text-gray-700">Tagline</label>
            <input 
              id="tagline"
              name="tagline" 
              defaultValue={settings?.tagline || ''} 
              placeholder="A short, catchy phrase for your garden"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 text-gray-900"
            />
          </div>

          <div>
            <label htmlFor="description" className="mb-1 block text-sm font-medium text-gray-700">Description</label>
            <textarea 
              id="description"
              name="description" 
              defaultValue={venue?.description || ''}
              rows={4}
              placeholder="Tell visitors about your garden..."
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 text-gray-900"
            />
          </div>

          <section className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="mb-1 text-lg font-semibold">Garden Logo</h2>
            <p className="mb-4 text-sm text-gray-500">The logo appears next to your garden name on the public website.</p>
            {settings?.logo_url && (
              <div className="mb-4 flex items-center gap-4">
                <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-gray-200 bg-white">
                  <Image src={settings.logo_url} alt="Current garden logo" fill sizes="80px" unoptimized className="object-contain p-2" />
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" name="remove_logo" className="h-4 w-4 rounded border-gray-300 accent-green-700" />
                  Remove current logo
                </label>
              </div>
            )}
            <label htmlFor="logo" className="mb-1 block text-sm font-medium text-gray-700">
              {settings?.logo_url ? 'Replace logo' : 'Upload logo'}
            </label>
            <input
              id="logo"
              name="logo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="w-full text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700 hover:file:bg-green-50"
            />
            <p className="mt-1 text-xs text-gray-500">JPEG, PNG, WebP, or GIF; up to 8 MB.</p>
          </section>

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
      </div>
    </div>
  )
}