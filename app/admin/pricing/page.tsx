import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { revalidatePath } from 'next/cache'
import Image from 'next/image'
import { ImageIcon } from 'lucide-react'

type AdminPricingClient = Awaited<ReturnType<typeof createClient>>

const imageExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

async function getAdminTenantId(supabase: AdminPricingClient) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify admin before pricing change:', authError)
    redirect('/admin/pricing?status=error')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load admin profile before pricing change:', profileError)
    redirect('/admin/pricing?status=error')
  }
  if (!profile?.tenant_id) redirect('/admin')

  return profile.tenant_id
}

function getImageFile(formData: FormData) {
  const value = formData.get('image')
  return value instanceof File && value.size > 0 ? value : null
}

function validateImage(file: File | null) {
  if (!file) return 'empty'
  if (file.size > 8 * 1024 * 1024) return 'too-large'
  if (!imageExtensions[file.type.toLowerCase()]) return 'invalid'
  return 'valid'
}

async function uploadPricingImage(
  supabase: AdminPricingClient,
  tenantId: string,
  file: File,
) {
  const extension = imageExtensions[file.type.toLowerCase()]
  const path = `${tenantId}/pricing/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage
    .from('tenant-media')
    .upload(path, file, { contentType: file.type, upsert: false })

  if (error) {
    console.error('Failed to upload pricing image:', error)
    return null
  }

  const { data: { publicUrl } } = supabase.storage
    .from('tenant-media')
    .getPublicUrl(path)

  return { path, url: publicUrl }
}

async function removePricingImage(supabase: AdminPricingClient, path: string) {
  const { error } = await supabase.storage.from('tenant-media').remove([path])
  if (error) console.error('Failed to remove pricing image:', error)
}

function getPricingFields(formData: FormData) {
  const labelValue = formData.get('label')
  const amountValue = formData.get('amount')
  const notesValue = formData.get('notes')
  const label = typeof labelValue === 'string' ? labelValue.trim() : ''
  const amount = typeof amountValue === 'string' ? Number(amountValue) : Number.NaN
  const notes = typeof notesValue === 'string' ? notesValue.trim() : ''

  if (!label || !Number.isFinite(amount) || amount < 0) {
    redirect('/admin/pricing?status=invalid')
  }

  return { label, amount, notes }
}

async function addPricing(formData: FormData) {
  'use server'
  const supabase = await createClient()
  const tenantId = await getAdminTenantId(supabase)
  const { label, amount, notes } = getPricingFields(formData)
  const file = getImageFile(formData)
  const imageStatus = validateImage(file)

  if (imageStatus === 'invalid' || imageStatus === 'too-large') {
    redirect(`/admin/pricing?status=${imageStatus === 'invalid' ? 'invalid-image' : 'image-too-large'}`)
  }

  const { data: venue, error: venueError } = await supabase
    .from('venues')
    .select('id')
    .eq('tenant_id', tenantId)
    .single()

  if (venueError || !venue) {
    console.error('Failed to load venue before adding pricing item:', venueError)
    redirect('/admin/pricing?status=error')
  }

  const uploadedImage = file
    ? await uploadPricingImage(supabase, tenantId, file)
    : null
  if (file && !uploadedImage) redirect('/admin/pricing?status=error')

  const { error: insertError } = await supabase.from('pricing_items').insert({
    tenant_id: tenantId,
    venue_id: venue.id,
    label,
    amount,
    notes,
    image_url: uploadedImage?.url ?? null,
    image_path: uploadedImage?.path ?? null,
  })

  if (insertError) {
    console.error('Failed to add pricing item:', insertError)
    if (uploadedImage) await removePricingImage(supabase, uploadedImage.path)
    redirect('/admin/pricing?status=error')
  }

  revalidatePath('/admin/pricing')
  revalidatePath('/', 'layout')
  redirect('/admin/pricing?status=added')
}

async function updatePricing(formData: FormData) {
  'use server'
  const supabase = await createClient()
  const tenantId = await getAdminTenantId(supabase)
  const idValue = formData.get('id')
  const id = typeof idValue === 'string' ? idValue : ''
  if (!id) redirect('/admin/pricing?status=not-found')

  const { label, amount, notes } = getPricingFields(formData)
  const file = getImageFile(formData)
  const imageStatus = validateImage(file)
  if (imageStatus === 'invalid' || imageStatus === 'too-large') {
    redirect(`/admin/pricing?status=${imageStatus === 'invalid' ? 'invalid-image' : 'image-too-large'}`)
  }

  const { data: currentItem, error: itemError } = await supabase
    .from('pricing_items')
    .select('image_url, image_path')
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .single()

  if (itemError || !currentItem) {
    if (itemError) console.error('Failed to load pricing item before edit:', itemError)
    redirect('/admin/pricing?status=not-found')
  }

  const uploadedImage = file
    ? await uploadPricingImage(supabase, tenantId, file)
    : null
  if (file && !uploadedImage) redirect('/admin/pricing?status=error')

  const { error: updateError } = await supabase
    .from('pricing_items')
    .update({
      label,
      amount,
      notes,
      ...(uploadedImage && {
        image_url: uploadedImage.url,
        image_path: uploadedImage.path,
      }),
    })
    .eq('id', id)
    .eq('tenant_id', tenantId)

  if (updateError) {
    console.error('Failed to update pricing item:', updateError)
    if (uploadedImage) await removePricingImage(supabase, uploadedImage.path)
    redirect('/admin/pricing?status=error')
  }

  if (uploadedImage && currentItem.image_path) {
    await removePricingImage(supabase, currentItem.image_path)
  }

  revalidatePath('/admin/pricing')
  revalidatePath('/', 'layout')
  redirect('/admin/pricing?status=updated')
}

async function deletePricing(formData: FormData) {
  'use server'
  const supabase = await createClient()
  const tenantId = await getAdminTenantId(supabase)
  const idValue = formData.get('id')
  const id = typeof idValue === 'string' ? idValue : ''
  if (!id) redirect('/admin/pricing?status=not-found')

  const { data: item, error: itemError } = await supabase
    .from('pricing_items')
    .select('image_path')
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .single()

  if (itemError || !item) {
    if (itemError) console.error('Failed to load pricing item before delete:', itemError)
    redirect('/admin/pricing?status=not-found')
  }

  const { data: deletedItems, error: deleteError } = await supabase
    .from('pricing_items')
    .delete()
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .select('id')

  if (deleteError || !deletedItems?.length) {
    if (deleteError) console.error('Failed to delete pricing item:', deleteError)
    redirect('/admin/pricing?status=error')
  }

  if (item.image_path) await removePricingImage(supabase, item.image_path)

  revalidatePath('/admin/pricing')
  revalidatePath('/', 'layout')
  redirect('/admin/pricing?status=deleted')
}

const statusMessages: Record<string, { message: string; error?: boolean }> = {
  added: { message: 'Pricing item added successfully.' },
  updated: { message: 'Pricing item updated successfully.' },
  deleted: { message: 'Pricing item deleted successfully.' },
  error: { message: 'The pricing item could not be saved. Please try again.', error: true },
  invalid: { message: 'Enter an item name and a valid price.', error: true },
  'invalid-image': { message: 'Choose a JPEG, PNG, WebP, or GIF image.', error: true },
  'image-too-large': { message: 'The image must be 8 MB or smaller.', error: true },
  'not-found': { message: 'That pricing item was not found.', error: true },
}

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const search = await searchParams
  const status = typeof search.status === 'string' ? statusMessages[search.status] : undefined
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Failed to verify user before loading pricing:', authError)
    redirect('/admin/login')
  }
  if (!user) redirect('/admin/login')

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('Failed to load admin profile for pricing page:', profileError)
    redirect('/admin')
  }
  if (!profile?.tenant_id) redirect('/admin')

  const { data: pricing, error: pricingError } = await supabase
    .from('pricing_items')
    .select('*')
    .eq('tenant_id', profile.tenant_id)
    .order('label', { ascending: true })

  if (pricingError) console.error('Failed to load pricing items:', pricingError)

  return (
    <div className="min-h-screen bg-gray-50 p-8 text-gray-900">
      <div className="mx-auto max-w-7xl rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-8 flex items-center justify-between border-b pb-4">
          <h1 className="text-2xl font-bold">Manage Rooms & Pricing</h1>
          <Link href="/admin" className="font-medium text-gray-500 hover:text-gray-900">← Back to Dashboard</Link>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]">
          <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
            {status && (
              <p
                role={status.error ? 'alert' : 'status'}
                className={`rounded-md border p-4 ${status.error ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-700'}`}
              >
                {status.message}
              </p>
            )}

            <section aria-labelledby="add-pricing-heading" className="rounded-lg border border-gray-200 bg-gray-50 p-5">
              <h2 id="add-pricing-heading" className="mb-5 text-xl font-bold">Add an Item</h2>
              <form action={addPricing} className="grid grid-cols-1 gap-4">
                <div>
                  <label htmlFor="new-item-label" className="mb-1 block text-sm font-medium text-gray-700">Item Name</label>
                  <input id="new-item-label" name="label" required placeholder="e.g. Standard Room" className="w-full rounded-md border px-3 py-2" />
                </div>
                <div>
                  <label htmlFor="new-item-amount" className="mb-1 block text-sm font-medium text-gray-700">Price (ZMW)</label>
                  <input id="new-item-amount" name="amount" type="number" min="0" step="0.01" required placeholder="50" className="w-full rounded-md border px-3 py-2" />
                </div>
                <div>
                  <label htmlFor="new-item-notes" className="mb-1 block text-sm font-medium text-gray-700">Notes</label>
                  <input id="new-item-notes" name="notes" placeholder="e.g. per night, includes breakfast" className="w-full rounded-md border px-3 py-2" />
                </div>
                <div className="min-w-0">
                  <label htmlFor="new-item-image" className="mb-1 block text-sm font-medium text-gray-700">Item Image</label>
                  <input
                    id="new-item-image"
                    name="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="w-full min-w-0 text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-green-50 file:px-3 file:py-2 file:font-semibold file:text-green-700 hover:file:bg-green-100"
                  />
                  <p className="mt-1 text-xs text-gray-500">JPEG, PNG, WebP, or GIF; up to 8 MB.</p>
                </div>
                <button type="submit" className="w-full rounded-md bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700">
                  Add Item
                </button>
              </form>
            </section>
          </aside>

          <section aria-labelledby="pricing-items-heading" className="min-w-0 rounded-lg border border-gray-200 p-5">
            <h2 id="pricing-items-heading" className="mb-4 text-xl font-bold">Your Items</h2>
            {pricingError ? (
              <p role="alert" className="text-sm text-red-600">Pricing items could not be loaded. Please refresh the page.</p>
            ) : (
              <div className="space-y-4">
                {pricing?.map((item) => (
                  <article key={item.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md bg-gray-100 sm:w-40">
                        {item.image_url ? (
                          <Image
                            src={item.image_url}
                            alt={item.label}
                            fill
                            sizes="160px"
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-gray-400">
                            <ImageIcon className="h-8 w-8" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-1 items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-bold">{item.label}</h3>
                          {item.notes && <p className="text-sm text-gray-500">{item.notes}</p>}
                          <p className="mt-2 font-bold text-green-700">ZMW {item.amount}</p>
                        </div>
                        <form action={deletePricing}>
                          <input type="hidden" name="id" value={item.id} />
                          <button type="submit" className="text-sm font-medium text-red-500 hover:text-red-700">Delete</button>
                        </form>
                      </div>
                    </div>

                    <details className="mt-4 border-t border-gray-100 pt-3">
                      <summary className="w-fit cursor-pointer text-sm font-semibold text-green-700 hover:text-green-800">Edit item</summary>
                      <form action={updatePricing} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <input type="hidden" name="id" value={item.id} />
                        <div>
                          <label htmlFor={`label-${item.id}`} className="mb-1 block text-sm font-medium text-gray-700">Item Name</label>
                          <input id={`label-${item.id}`} name="label" required defaultValue={item.label} className="w-full rounded-md border px-3 py-2" />
                        </div>
                        <div>
                          <label htmlFor={`amount-${item.id}`} className="mb-1 block text-sm font-medium text-gray-700">Price (ZMW)</label>
                          <input id={`amount-${item.id}`} name="amount" type="number" min="0" step="0.01" required defaultValue={item.amount} className="w-full rounded-md border px-3 py-2" />
                        </div>
                        <div>
                          <label htmlFor={`notes-${item.id}`} className="mb-1 block text-sm font-medium text-gray-700">Notes</label>
                          <input id={`notes-${item.id}`} name="notes" defaultValue={item.notes || ''} className="w-full rounded-md border px-3 py-2" />
                        </div>
                        <div>
                          <label htmlFor={`image-${item.id}`} className="mb-1 block text-sm font-medium text-gray-700">Replace Image</label>
                          <input
                            id={`image-${item.id}`}
                            name="image"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            className="w-full text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-green-50 file:px-3 file:py-2 file:font-semibold file:text-green-700 hover:file:bg-green-100"
                          />
                        </div>
                        <button type="submit" className="rounded-md bg-gray-900 px-4 py-2 font-medium text-white hover:bg-gray-800 md:col-span-2">
                          Save Changes
                        </button>
                      </form>
                    </details>
                  </article>
                ))}
                {pricing?.length === 0 && <p className="py-4 text-center text-gray-500">No pricing items added yet.</p>}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
