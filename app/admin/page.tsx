import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { AlertCircle, BedDouble, Check, ImageIcon, MapPin, Settings } from 'lucide-react'

export default async function AdminDashboard() {
  const supabase = await createClient()

  // 1. Check if user is logged in
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/admin/login')
  }

  // 2. Fetch their profile to get tenant_id and role
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, tenant_id, full_name')
    .eq('id', user.id)
    .single()

  // If they are a Super Admin, send them to the platform dashboard
  if (profile?.role === 'super_admin') {
    redirect('/super-admin')
  }

  // If they are not linked to a tenant, show an error
  if (!profile?.tenant_id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-lg shadow text-center max-w-md">
          <h1 className="text-xl font-bold text-red-600 mb-2">Account Not Linked</h1>
          <p className="text-gray-600 mb-4">Your account is not linked to any garden yet. Please contact the platform administrator.</p>
          <a href="/admin/login" className="text-green-600 font-medium hover:underline">Return to Login</a>
        </div>
      </div>
    )
  }

  // 3. Fetch their Tenant and Venue data
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*, venues(*), site_settings(*)')
    .eq('id', profile.tenant_id)
    .single()

  const venue = tenant?.venues?.[0]
  const settings = tenant?.site_settings?.[0]

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-12">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: tenant?.primary_color || '#1f6f43' }}
          >
            {tenant?.name?.charAt(0)}
          </div>
          <span className="font-bold text-lg">{tenant?.name} Dashboard</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">Welcome, {profile.full_name}</span>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-red-600 font-medium hover:underline">Log Out</button>
          </form>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto mt-8 px-4">
        {/* Status Banner */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold">Site Status</h2>
            <p className="text-sm text-gray-500">
              Your public URL is: <a href={`/${tenant?.slug}`} target="_blank" className="text-green-600 hover:underline">localhost:3000/{tenant?.slug}</a>
            </p>
          </div>
          <span className={`px-4 py-2 rounded-full text-sm font-bold uppercase ${
            tenant?.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
          }`}>
            {tenant?.status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Quick Actions Card */}
          <div className="md:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold mb-4">Manage Your Garden</h2>
            <div className="grid grid-cols-2 gap-4">
              <Link href="/admin/gallery" className="block p-4 border border-gray-200 rounded-lg text-left hover:border-green-500 hover:bg-green-50 transition-colors group">
                <ImageIcon className="mb-2 h-6 w-6 text-green-600 group-hover:scale-110 transition-transform" aria-hidden="true" />
                <span className="font-semibold block">Gallery & Media</span>
                <span className="text-xs text-gray-500">Upload and manage your photos</span>
              </Link>
              <Link href="/admin/pricing" className="block p-4 border border-gray-200 rounded-lg text-left hover:border-green-500 hover:bg-green-50 transition-colors group">
                <BedDouble className="mb-2 h-6 w-6 text-green-600 group-hover:scale-110 transition-transform" aria-hidden="true" />
                <span className="font-semibold block">Rooms & Pricing</span>
                <span className="text-xs text-gray-500">Manage rates and menus</span>
              </Link>
              <Link href="/admin/settings" className="block p-4 border border-gray-200 rounded-lg text-left hover:border-green-500 hover:bg-green-50 transition-colors group">
                <Settings className="mb-2 h-6 w-6 text-green-600 group-hover:scale-110 transition-transform" aria-hidden="true" />
                <span className="font-semibold block">Edit Profile</span>
                <span className="text-xs text-gray-500">Tagline, description & garden logo</span>
              </Link>
              <Link href="/admin/contacts" className="block p-4 border border-gray-200 rounded-lg text-left hover:border-green-500 hover:bg-green-50 transition-colors group">
                <MapPin className="mb-2 h-6 w-6 text-green-600 group-hover:scale-110 transition-transform" aria-hidden="true" />
                <span className="font-semibold block">Contacts & Location</span>
                <span className="text-xs text-gray-500">Phone, WhatsApp, address & map</span>
              </Link>
            </div>
          </div>

          {/* Profile Completeness */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold mb-4">Profile Setup</h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center"><Check className="h-4 w-4" aria-hidden="true" /></div>
                <span className="text-sm font-medium text-gray-700">Account Created</span>
              </div>
              <div className={`flex items-center gap-3 ${settings?.tagline ? 'text-green-700' : 'text-gray-400'}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${settings?.tagline ? 'bg-green-100 text-green-600' : 'bg-gray-100'}`}>
                  {settings?.tagline ? <Check className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
                </div>
                <span className="text-sm font-medium">Add Tagline</span>
              </div>
              <div className={`flex items-center gap-3 ${venue?.whatsapp ? 'text-green-700' : 'text-gray-400'}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${venue?.whatsapp ? 'bg-green-100 text-green-600' : 'bg-gray-100'}`}>
                  {venue?.whatsapp ? <Check className="h-4 w-4" aria-hidden="true" /> : <AlertCircle className="h-4 w-4" aria-hidden="true" />}
                </div>
                <span className="text-sm font-medium">Add WhatsApp</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-6 pt-4 border-t border-gray-100">
              Complete your profile to get published.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}