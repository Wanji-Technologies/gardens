import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Compass, Flower2, Hotel, ImageIcon, MapPin, PartyPopper, Search, TreePine, WavesHorizontal } from 'lucide-react'
import CompanyFooter from '@/components/company-footer'
import { tenantCategoryOptions } from '@/utils/tenant-categories'

type PlatformHomePageProps = {
  searchParams: Promise<{
    q?: string | string[]
    city?: string | string[]
  }>
}

type TenantListing = {
  id: string
  name: string
  slug: string
  categories?: string[] | null
  venues: { name: string | null; city: string | null; description: string | null }[] | null
  media: { url: string }[] | null
}

type TenantQueryError = {
  code?: string
  message: string
  details?: string | null
  hint?: string | null
}

function getSearchParam(value: string | string[] | undefined) {
  return typeof value === 'string' ? value.trim() : ''
}

const escapeExperiences = [
  { label: 'Gardens', icon: Flower2, query: 'gardens', style: 'from-emerald-100 to-green-50 text-green-900' },
  { label: 'Parks', icon: TreePine, query: 'parks', style: 'from-lime-100 to-emerald-50 text-emerald-900' },
  { label: 'Recreation', icon: Compass, query: 'recreation', style: 'from-teal-100 to-cyan-50 text-teal-900' },
  { label: 'Hotels', icon: Hotel, query: 'hotel', style: 'from-sky-100 to-cyan-50 text-sky-900' },
  { label: 'Event Venues', icon: PartyPopper, query: 'event', style: 'from-orange-100 to-amber-50 text-amber-900' },
  { label: 'Resorts', icon: WavesHorizontal, query: 'resorts', style: 'from-blue-100 to-teal-50 text-blue-900' },
]

export default async function PlatformHomePage({ searchParams }: PlatformHomePageProps) {
  const { q, city } = await searchParams
  const searchQuery = getSearchParam(q)
  const normalizedQuery = searchQuery.toLocaleLowerCase()
  const selectedCity = getSearchParam(city)
  const supabase = await createClient()

  let tenants: TenantListing[] | null = null
  let error: TenantQueryError | null = null
  const tenantsWithCategories = await supabase
    .from('tenants')
    .select(`
      id, name, slug, categories,
      venues (name, city, description),
      media (url)
    `)
    .eq('status', 'published')
    .order('created_at', { ascending: false })

  if (tenantsWithCategories.error?.code === '42703') {
    const tenantsWithoutCategories = await supabase
      .from('tenants')
      .select(`
        id, name, slug,
        venues (name, city, description),
        media (url)
      `)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
    tenants = tenantsWithoutCategories.data as TenantListing[] | null
    error = tenantsWithoutCategories.error
  } else {
    tenants = tenantsWithCategories.data as TenantListing[] | null
    error = tenantsWithCategories.error
  }
  if (error) {
    console.error('Failed to load public escape listings:', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    })
    throw new Error('Failed to load public escape listings')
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
      || (tenant.categories ?? []).some((category: string) => {
        const label = tenantCategoryOptions.find((option) => option.value === category)?.label
        return (label ?? category.replaceAll('-', ' ')).toLocaleLowerCase().includes(normalizedQuery)
      })
    const matchesCity = !selectedCity || tenant.venues?.some((venue) => venue.city === selectedCity)

    return matchesQuery && matchesCity
  })

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Top Navigation */}
      <nav className="border-b border-gray-200 bg-white px-6 py-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" aria-label="Zed Escapes home" className="flex items-center">
            <Image
              src="/zed-escapes-logo.png"
              alt="Zed Escapes"
              width={190}
              height={190}
              priority
              className="h-16 w-auto object-contain"
            />
          </Link>
          <Link href="/admin/login" className="rounded-full border border-green-700 px-4 py-2 text-sm font-semibold text-green-800 transition-colors hover:bg-green-700 hover:text-white">
            Admin Login
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative isolate overflow-hidden px-6 py-16 text-center text-white md:py-20">
        <Image
          src="/garden-hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-green-950/35 via-green-950/65 to-green-950/90" />
        <div className="relative mx-auto max-w-3xl">
          <h2 className="mx-auto mb-4 max-w-4xl text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl">
            <span className="block">Where Will Your Next</span>
            <span className="block">Escape Take You?</span>
          </h2>
        <p className="text-lg md:text-xl font-light mb-8 text-green-50">
  Discover unforgettable gardens, stays and recreation parks across Zambia.
</p>
          
          <form action="/" method="get" className="mx-auto flex max-w-3xl flex-col gap-2 rounded-3xl bg-white p-2 text-left shadow-2xl sm:flex-row sm:items-center">
            <label className="flex min-w-0 flex-1 items-center gap-3 px-4 sm:border-r sm:border-gray-200">
              <Search className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
              <span className="sr-only">Search destinations by name or location</span>
              <input
                type="search"
                name="q"
                defaultValue={searchQuery}
                placeholder="Hotel, garden, park or location"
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
                  className="rounded-full border border-gray-200 px-4 py-3 text-gray-700 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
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
              <span>Find an escape</span>
            </button>
          </form>
          <Link href="#featured-gardens" className="mt-6 inline-block text-sm font-semibold text-white underline decoration-white/60 underline-offset-4 hover:decoration-white">
            Browse all places
          </Link>
        </div>
      </header>

      <section aria-label="Explore by experience" className="relative z-10 -mt-8 px-6">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {escapeExperiences.map(({ label, icon: Icon, query, style }) => {
            const isActive = normalizedQuery === query || normalizedQuery === label.toLocaleLowerCase()

            return (
              <Link
                key={label}
                href={`/?q=${encodeURIComponent(query)}`}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br px-3 py-3 text-center shadow-lg ring-1 ring-black/5 transition duration-200 hover:-translate-y-1 hover:shadow-xl ${
                  isActive ? 'ring-2 ring-green-700' : ''
                } ${style}`}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/75">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold">{label}</span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Directory Grid */}
      <main id="featured-gardens" className="mx-auto max-w-7xl scroll-mt-8 px-6 pt-8 pb-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              {searchQuery || selectedCity ? 'Search results' : 'Places to explore'}
            </h2>
            <p className="mt-2 text-gray-500">
              {searchQuery || selectedCity
                ? `${matchingTenants.length} ${matchingTenants.length === 1 ? 'place' : 'places'} found`
                : 'Discover gardens and exceptional destinations for your next escape.'}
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
            <h3 className="mb-2 text-xl font-bold text-gray-900">No destinations published yet</h3>
            <p className="text-gray-500">Check back soon as we add Zambia&apos;s best escapes.</p>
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
                  : 'Explore this destination for your next escape.')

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
                        alt={`View of ${tenant.name}`}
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
                      <span>Explore place</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-200 bg-white py-20 text-center">
            <h3 className="mb-2 text-xl font-bold text-gray-900">No places match your search</h3>
            <p className="text-gray-500">Try another destination name or choose a different location.</p>
            <Link href="/" className="mt-5 inline-flex rounded-full bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800">
              Show all places
            </Link>
          </div>
        )}
      </main>

      <CompanyFooter />
    </div>
  )
}