import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { revalidatePath } from 'next/cache'
import { ExternalLink, Plus } from 'lucide-react'
import { tenantCategoryOptions } from '@/utils/tenant-categories'

// Server Action to toggle status
async function togglePublish(formData: FormData) {
  'use server'
  const id = formData.get('id') as string
  const currentStatus = formData.get('status') as string
  const newStatus = currentStatus === 'published' ? 'draft' : 'published'
  
  const supabase = await createClient()
  await supabase.from('tenants').update({ status: newStatus }).eq('id', id)
  
  // Also update the venue status so the public page works
  await supabase.from('venues').update({ status: newStatus }).eq('tenant_id', id)

  revalidatePath('/super-admin')
}

export default async function SuperAdminDashboard() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'super_admin') {
    return <div className="p-8 text-red-600 font-bold">Access Denied. You are not a Super Admin.</div>
  }

  const { data: tenants } = await supabase
    .from('tenants')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-gray-50 p-8 text-gray-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Platform Super-Admin</h1>
            <p className="text-gray-600">Manage all destinations and tenants</p>
          </div>
          <Link 
            href="/super-admin/new" 
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-md font-medium transition-colors flex items-center gap-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create New Destination</span>
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b border-gray-200 text-gray-900">
                <th className="p-4 font-semibold">Destination Name</th>
                <th className="p-4 font-semibold">Categories</th>
                <th className="p-4 font-semibold">Slug (URL)</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Created</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tenants?.map((tenant) => (
                <tr key={tenant.id} className="border-b border-gray-100 hover:bg-gray-50 text-gray-900">
                  <td className="p-4 font-medium">{tenant.name}</td>
                  <td className="p-4 text-gray-600 text-sm">
                    {(tenant.categories ?? [])
                      .map((category: string) =>
                        tenantCategoryOptions.find((option) => option.value === category)?.label ?? category
                      )
                      .join(', ')}
                  </td>
                  <td className="p-4 text-gray-600">/{tenant.slug}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${
                      tenant.status === 'published' ? 'bg-green-100 text-green-800' : 
                      tenant.status === 'draft' ? 'bg-yellow-100 text-yellow-800' : 
                      'bg-red-100 text-red-800'
                    }`}>
                      {tenant.status}
                    </span>
                  </td>
                  <td className="p-4 text-gray-600 text-sm">
                    {new Date(tenant.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-right flex justify-end gap-4 items-center">
                    <Link href={`/${tenant.slug}`} target="_blank" className="text-blue-600 hover:underline text-sm font-medium">
                      <span className="inline-flex items-center gap-1">
                        <span>View</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                    <form action={togglePublish}>
                      <input type="hidden" name="id" value={tenant.id} />
                      <input type="hidden" name="status" value={tenant.status} />
                      <button 
                        type="submit" 
                        className={`text-sm font-medium px-3 py-1 rounded-md border ${
                          tenant.status === 'published' 
                            ? 'border-red-200 text-red-600 hover:bg-red-50' 
                            : 'border-green-200 text-green-600 hover:bg-green-50'
                        }`}
                      >
                        {tenant.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}