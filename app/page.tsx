import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ImageIcon, MapPin, Search } from 'lucide-react'
import CompanyFooter from '@/components/company-footer'

type PlatformHomePageProps = {
  searchParams: Promise<{
    q?: string | string[]
    city?: string | string[]
  }>
}

function getSearchParam(value: string | string[] | undefined) {
  return typeof value === 'string' ? value.trim() : ''
}

export default async function PlatformHomePage({ searchParams }: PlatformHomePageProps) {
  const { q, city } = await searchParams
  const searchQuery = getSearchParam(q)
  const normalizedQuery = searchQuery.toLocaleLowerCase()
  const selectedCity = getSearchParam(city)
  const supabase = await createClient()

  const { data: tenants, error } = await supabase
    .from('tenants')
    .select(`
      id, name, slug,
      venues (name, city, description),
      media (url)
    `)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
  if (error) {
    console.error('Failed to load public gardens:', error)
    throw new Error('Failed to load public gardens')
  }

  const publishedTenants = tenants ?? []
  const cities = Array.from(new Set(
    publishedTenants.flatMap((tenant) =>
      tenant.venues?.map((venue) => venue.city).filter((value): value is string => Boolean(value)) ?? []
    )
  )).sort((a, b) => a.localeCompare(b))
  const matchingTenants = publishedTenants.filter((tenant) => {
    const matchesQuery = !normalizedQuery || [
      tenant.name,
      ...((tenant.venues ?? []).flatMap((venue) => [venue.name, venue.city, venue.description])),
    ].some((value) => typeof value === 'string' && value.toLocaleLowerCase().includes(normalizedQuery))
    const matchesCity = !selectedCity || tenant.venues?.some((venue) => venue.city === selectedCity)

    return matchesQuery && matchesCity
  })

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
      <header className="relative isolate overflow-hidden px-6 py-24 text-center text-white md:py-32">
        <Image
          src="/garden-hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-green-950/85 via-green-950/65 to-green-950/45" />
        <div className="relative mx-auto max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight">
            Discover the Best Gardens in Zambia
          </h1>
          <p className="text-lg md:text-xl font-light mb-8 text-green-100">
            Find the perfect venue for your wedding, party, or getaway across the Copperbelt and beyond.
          </p>
          
          <form action="/" method="get" className="mx-auto flex max-w-3xl flex-col gap-2 rounded-3xl bg-white p-2 text-left shadow-2xl sm:flex-row sm:items-center">
            <label className="flex min-w-0 flex-1 items-center gap-3 px-4">
              <Search className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
              <span className="sr-only">Search gardens by name or location</span>
              <input
                type="search"
                name="q"
                defaultValue={searchQuery}
                placeholder="Garden name or location"
                className="min-w-0 flex-1 py-3 text-gray-900 outline-none placeholder:text-gray-400"
              />
            </label>
            {cities.length > 0 && (
              <>
                <label className="sr-only" htmlFor="garden-city">Filter by city</label>
                <select
                  id="garden-city"
                  name="city"
                  defaultValue={selectedCity}
                  className="rounded-full border border-gray-200 px-4 py-3 text-gray-700 outline-none focus:border-green-600"
                >
                  <option value="">All locations</option>
                  {cities.map((cityName) => (
                    <option key={cityName} value={cityName}>{cityName}</option>
                  ))}
                </select>
              </>
            )}
            <button className="flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-green-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Find a garden</span>
            </button>
          </form>
          <Link href="#featured-gardens" className="mt-6 inline-block text-sm font-semibold text-white underline decoration-white/60 underline-offset-4 hover:decoration-white">
            Browse all gardens
          </Link>
        </div>
      </header>

      {/* Directory Grid */}
      <main id="featured-gardens" className="mx-auto max-w-7xl scroll-mt-8 px-6 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              {searchQuery || selectedCity ? 'Search results' : 'Gardens to explore'}
            </h2>
            <p className="mt-2 text-gray-500">
              {searchQuery || selectedCity
                ? `${matchingTenants.length} ${matchingTenants.length === 1 ? 'garden' : 'gardens'} found`
                : 'Discover gardens and venues for your next occasion.'}
            </p>
          </div>
          {(searchQuery || selectedCity) && (
            <Link href="/" className="text-sm font-semibold text-green-700 hover:text-green-900 hover:underline">
              Clear filters
            </Link>
          )}
        </div>

        {publishedTenants.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white py-20 text-center">
            <h3 className="mb-2 text-xl font-bold text-gray-900">No gardens published yet</h3>
            <p className="text-gray-500">Check back soon as we onboard more gardens.</p>
          </div>
        ) : matchingTenants.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {matchingTenants.map((tenant) => {
              const coverImage = tenant.media?.[0]?.url
              const venue = tenant.venues?.[0]
              const city = venue?.city || 'Location not listed'
              const description = venue?.description?.trim()
                || (venue?.name && venue.name !== tenant.name
                  ? venue.name
                  : 'Explore this garden for your next event.')

              return (
                <Link
                  href={`/${tenant.slug}`}
                  key={tenant.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-700"
                >
                  <div className="relative h-64 overflow-hidden bg-green-50">
                    {coverImage ? (
                      <Image
                        src={coverImage}
                        alt={`Garden at ${tenant.name}`}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                        unoptimized
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-green-800">
                        <ImageIcon className="h-10 w-10" aria-hidden="true" />
                        <span className="text-sm font-medium">Photos coming soon</span>
                      </div>
                    )}
                    <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-gray-700 backdrop-blur">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{city}</span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="mb-2 text-xl font-bold text-gray-900 transition-colors group-hover:text-green-700">
                      {tenant.name}
                    </h3>
                    <p className="mb-5 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-600">
                      {description}
                    </p>
                    <div className="mt-auto flex items-center gap-1 text-sm font-semibold text-green-700">
                      <span>Explore garden</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-200 bg-white py-20 text-center">
            <h3 className="mb-2 text-xl font-bold text-gray-900">No gardens match your search</h3>
            <p className="text-gray-500">Try another garden name or choose a different location.</p>
            <Link href="/" className="mt-5 inline-flex rounded-full bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800">
              Show all gardens
            </Link>
          </div>
        )}
      </main>

      <CompanyFooter />
    </div>
  )
}