import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { revalidatePath } from 'next/cache'

// Server Action to add a pricing item
async function addPricing(formData: FormData) {
  'use server'
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return redirect('/admin/login')

  const { data: profile } = await supabase.from('user_profiles').select('tenant_id').eq('id', user.id).single()
  if (!profile?.tenant_id) return

  const { data: venue } = await supabase.from('venues').select('id').eq('tenant_id', profile.tenant_id).single()

  const label = formData.get('label') as string
  const amount = parseFloat(formData.get('amount') as string)
  const notes = formData.get('notes') as string

  await supabase.from('pricing_items').insert({
    tenant_id: profile.tenant_id,
    venue_id: venue?.id,
    label,
    amount,
    notes
  })

  revalidatePath('/admin/pricing')
  revalidatePath('/', 'layout')
}

// Server Action to delete a pricing item
async function deletePricing(formData: FormData) {
  'use server'
  const id = formData.get('id') as string
  const supabase = await createClient()
  await supabase.from('pricing_items').delete().eq('id', id)
  
  revalidatePath('/admin/pricing')
  revalidatePath('/', 'layout')
}

export default async function PricingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { data: profile } = await supabase.from('user_profiles').select('tenant_id').eq('id', user.id).single()

  const { data: pricing } = await supabase
    .from('pricing_items')
    .select('*')
    .eq('tenant_id', profile?.tenant_id)
    .order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 p-8">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex justify-between items-center mb-8 border-b pb-4">
          <h1 className="text-2xl font-bold">Manage Pricing</h1>
          <Link href="/admin" className="text-gray-500 hover:text-gray-900 font-medium">← Back to Dashboard</Link>
        </div>

        {/* Add Form */}
        <form action={addPricing} className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-8 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Item Name</label>
            <input name="label" required placeholder="e.g. Entry Fee" className="w-full px-3 py-2 border rounded-md" />
          </div>
          <div className="md:col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Price (ZMW)</label>
            <input name="amount" type="number" step="0.01" required placeholder="50" className="w-full px-3 py-2 border rounded-md" />
          </div>
          <div className="md:col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <input name="notes" placeholder="e.g. per person" className="w-full px-3 py-2 border rounded-md" />
          </div>
          <div className="md:col-span-1">
            <button type="submit" className="w-full bg-green-600 text-white px-4 py-2 rounded-md font-medium hover:bg-green-700">
              Add Item
            </button>
          </div>
        </form>

        {/* List */}
        <div className="space-y-3">
          {pricing?.map((item) => (
            <div key={item.id} className="flex justify-between items-center p-4 border border-gray-200 rounded-lg bg-white shadow-sm">
              <div>
                <h3 className="font-bold text-lg">{item.label}</h3>
                <p className="text-gray-500 text-sm">{item.notes}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold text-green-700">ZMW {item.amount}</span>
                <form action={deletePricing}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className="text-red-500 hover:text-red-700 text-sm font-medium">Delete</button>
                </form>
              </div>
            </div>
          ))}
          {pricing?.length === 0 && <p className="text-gray-500 text-center py-4">No pricing items added yet.</p>}
        </div>
      </div>
    </div>
  )
}