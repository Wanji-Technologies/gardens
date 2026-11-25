import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import { ArrowRight, ImageIcon, MapPin, Search } from 'lucide-react'

export default async function PlatformHomePage() {
  const supabase = await createClient()

  // Fetch all published tenants and their first photo for the card
  const { data: tenants } = await supabase
    .from('tenants')
    .select(`
      *,
      venues (name, city),
      media (url)
    `)
    .eq('status', 'published')
    .order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
        <div className="font-bold text-2xl text-green-700">
          GardenVenues ZM
        </div>
        <div className="flex gap-4">
          <Link href="/admin/login" className="text-gray-600 font-medium hover:text-gray-900 px-4 py-2">
            Admin Login
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="bg-green-900 text-white py-20 px-6 text-center">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight">
            Discover the Best Gardens in Zambia
          </h1>
          <p className="text-lg md:text-xl font-light mb-8 text-green-100">
            Find the perfect venue for your wedding, party, or getaway across the Copperbelt and beyond.
          </p>
          
          {/* Search Bar (Visual only for now) */}
          <div className="max-w-xl mx-auto flex bg-white rounded-full overflow-hidden shadow-lg p-1">
            <input 
              type="text" 
              placeholder="Search by city or garden name..." 
              className="flex-1 px-6 py-3 text-gray-900 focus:outline-none"
            />
            <button className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-full font-medium transition-colors flex items-center gap-2">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search</span>
            </button>
          </div>
        </div>
      </header>

      {/* Directory Grid */}
      <main className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Featured Venues</h2>
            <p className="text-gray-500 mt-2">Browse our collection of premium gardens.</p>
          </div>
        </div>

        {tenants && tenants.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {tenants.map((tenant) => {
              // Get the first image for the card, or use a placeholder color
              const coverImage = tenant.media?.[0]?.url
              const city = tenant.venues?.[0]?.city || 'Zambia'
              
              return (
                <Link 
                  href={`/${tenant.slug}`} 
                  key={tenant.id}
                  className="group bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-200 hover:shadow-xl transition-all duration-300 flex flex-col"
                >
                  {/* Image Area */}
                  <div className="h-64 bg-gray-200 relative overflow-hidden">
                    {coverImage ? (
                      <img 
                        src={coverImage} 
                        alt={tenant.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400" style={{ backgroundColor: tenant.primary_color + '20' }}>
                        <ImageIcon className="h-12 w-12" aria-label="No image" />
                      </div>
                    )}
                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-gray-700 flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      <span>{city}</span>
                    </div>
                  </div>

                  {/* Content Area */}
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-green-700 transition-colors">
                      {tenant.name}
                    </h3>
                    <p className="text-gray-500 text-sm line-clamp-2 mb-4 flex-1">
                      {tenant.venues?.[0]?.name || 'A beautiful venue.'}
                    </p>
                    <div className="text-green-600 font-semibold text-sm flex items-center gap-1 mt-auto">
                      <span>View Venue</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
            <h3 className="text-xl font-bold text-gray-900 mb-2">No venues published yet</h3>
            <p className="text-gray-500">Check back soon as we onboard more gardens!</p>
          </div>
        )}
      </main>

      {/* Simple Footer */}
      <footer className="bg-white border-t border-gray-200 py-8 text-center text-gray-500 text-sm mt-12">
        © {new Date().getFullYear()} Wanji Technologies. All rights reserved.
      </footer>
    </div>
  )
}