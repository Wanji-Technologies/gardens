import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Trash2, Upload } from 'lucide-react'

type AdminClient = Awaited<ReturnType<typeof createClient>>

const imageExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

async function getAdminTenantId(supabase: AdminClient) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify admin before gallery change:', authError)
    redirect('/admin/gallery?status=error')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load admin profile before gallery change:', profileError)
    redirect('/admin/gallery?status=error')
  }
  if (!profile?.tenant_id) redirect('/admin')

  return profile.tenant_id
}

async function uploadPhoto(formData: FormData) {
  'use server'
  const supabase = await createClient()
  const tenantId = await getAdminTenantId(supabase)
  const file = formData.get('file')

  if (!(file instanceof File) || file.size === 0) {
    redirect('/admin/gallery?status=invalid')
  }
  if (file.size > 8 * 1024 * 1024) {
    redirect('/admin/gallery?status=large')
  }

  const extension = imageExtensions[file.type.toLowerCase()]
  if (!extension) redirect('/admin/gallery?status=invalid')

  const { data: venue, error: venueError } = await supabase
    .from('venues')
    .select('id')
    .eq('tenant_id', tenantId)
    .single()

  if (venueError || !venue) {
    console.error('Failed to load venue before gallery upload:', venueError)
    redirect('/admin/gallery?status=error')
  }

  const filePath = `${tenantId}/${Date.now()}-${crypto.randomUUID()}.${extension}`
  const { error: uploadError } = await supabase.storage
    .from('tenant-media')
    .upload(filePath, file, { contentType: file.type, upsert: false })

  if (uploadError) {
    console.error('Failed to upload gallery photo:', uploadError)
    redirect('/admin/gallery?status=error')
  }

  const { data: { publicUrl } } = supabase.storage
    .from('tenant-media')
    .getPublicUrl(filePath)

  const { error: insertError } = await supabase.from('media').insert({
    tenant_id: tenantId,
    venue_id: venue.id,
    kind: 'image',
    storage_path: filePath,
    url: publicUrl,
    caption: file.name,
  })

  if (insertError) {
    console.error('Failed to save gallery photo record:', insertError)
    const { error: cleanupError } = await supabase.storage
      .from('tenant-media')
      .remove([filePath])
    if (cleanupError) console.error('Failed to clean up uploaded gallery photo:', cleanupError)
    redirect('/admin/gallery?status=error')
  }

  revalidatePath('/admin/gallery')
  revalidatePath('/', 'layout')
  redirect('/admin/gallery?status=uploaded')
}

async function deletePhoto(formData: FormData) {
  'use server'
  const supabase = await createClient()
  const tenantId = await getAdminTenantId(supabase)
  const idValue = formData.get('id')
  const id = typeof idValue === 'string' ? idValue : ''
  if (!id) redirect('/admin/gallery?status=not-found')

  const { data: photo, error: photoError } = await supabase
    .from('media')
    .select('storage_path')
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .eq('kind', 'image')
    .single()

  if (photoError || !photo) {
    if (photoError) console.error('Failed to load gallery photo before delete:', photoError)
    redirect('/admin/gallery?status=not-found')
  }

  const { data: deletedPhotos, error: deleteError } = await supabase
    .from('media')
    .delete()
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .eq('kind', 'image')
    .select('id')

  if (deleteError || !deletedPhotos?.length) {
    if (deleteError) console.error('Failed to delete gallery photo record:', deleteError)
    redirect('/admin/gallery?status=error')
  }

  if (photo.storage_path) {
    const { error: storageError } = await supabase.storage
      .from('tenant-media')
      .remove([photo.storage_path])
    if (storageError) console.error('Failed to remove deleted gallery photo from storage:', storageError)
  }

  revalidatePath('/admin/gallery')
  revalidatePath('/', 'layout')
  redirect('/admin/gallery?status=deleted')
}

const statusMessages: Record<string, { message: string; error?: boolean }> = {
  uploaded: { message: 'Photo uploaded successfully.' },
  deleted: { message: 'Photo deleted successfully.' },
  invalid: { message: 'Choose a JPEG, PNG, WebP, or GIF image.' , error: true },
  large: { message: 'The image must be 8 MB or smaller.', error: true },
  error: { message: 'The gallery could not be updated. Please try again.', error: true },
  'not-found': { message: 'That photo was not found.', error: true },
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const search = await searchParams
  const status = typeof search.status === 'string' ? statusMessages[search.status] : undefined
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify user before loading gallery:', authError)
    redirect('/admin/login')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load admin profile for gallery:', profileError)
    redirect('/admin')
  }
  if (!profile?.tenant_id) redirect('/admin')

  const { data: photos, error: photosError } = await supabase
    .from('media')
    .select('id, url, caption')
    .eq('tenant_id', profile.tenant_id)
    .eq('kind', 'image')
    .order('created_at', { ascending: false })

  if (photosError) console.error('Failed to load gallery photos:', photosError)

  return (
    <main className="min-h-screen bg-gray-50 p-5 text-gray-900 sm:p-8">
      <div className="mx-auto max-w-6xl rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-8 flex items-center justify-between border-b pb-4">
          <h1 className="text-2xl font-bold">Gallery & Media</h1>
          <Link href="/admin" className="inline-flex items-center gap-2 font-medium text-gray-500 hover:text-gray-900">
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

        <form action={uploadPhoto} className="mb-8 flex flex-col gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label htmlFor="gallery-file" className="mb-1 block text-sm font-medium text-gray-700">Upload a photo</label>
            <input
              id="gallery-file"
              type="file"
              name="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              required
              className="w-full min-w-0 text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-green-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-green-700 hover:file:bg-green-100"
            />
            <p className="mt-1 text-xs text-gray-500">JPEG, PNG, WebP, or GIF; up to 8 MB.</p>
          </div>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-md bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Upload</span>
          </button>
        </form>

        {photosError ? (
          <p role="alert" className="text-sm text-red-600">Gallery photos could not be loaded. Please refresh the page.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {photos?.map((photo) => (
              <article key={photo.id} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                <div className="relative aspect-[4/3] bg-gray-100">
                  <Image
                    src={photo.url}
                    alt={photo.caption || 'Garden gallery photo'}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <form action={deletePhoto} className="flex items-center justify-between gap-3 p-3">
                  <span className="truncate text-sm text-gray-600">{photo.caption || 'Gallery photo'}</span>
                  <input type="hidden" name="id" value={photo.id} />
                  <button type="submit" className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </form>
              </article>
            ))}
            {photos?.length === 0 && <p className="text-sm text-gray-500">No photos uploaded yet.</p>}
          </div>
        )}
      </div>
    </main>
  )
}
