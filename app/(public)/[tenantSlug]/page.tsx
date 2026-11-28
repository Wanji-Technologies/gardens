import { getTenantBySlug } from '@/utils/get-tenant'
import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import Image from 'next/image'
import { CalendarDays, MapPin, Phone, Sprout, UtensilsCrossed } from 'lucide-react'
import HeroSlideshow from './hero-slideshow'

type TenantPricingItem = {
  id: string
  label: string
  amount: number
  notes: string | null
  image_url: string | null
}

export default async function TenantHomePage({ 
  params 
}: { 
  params: Promise<{ tenantSlug: string }> 
}) {
  const resolvedParams = await params
  const tenant = await getTenantBySlug(resolvedParams.tenantSlug)
  
  if (!tenant) notFound()

  const supabase = await createClient()
  const { data: settings, error: settingsError } = await supabase
    .from('site_settings')
    .select('tagline, logo_url')
    .eq('tenant_id', tenant.id)
    .limit(1)
    .maybeSingle()

  if (settingsError) {
    console.error('Failed to load public garden profile:', settingsError)
    throw new Error('Failed to load public garden profile')
  }

  const { data: media, error: mediaError } = await supabase
    .from('media')
    .select('id, url, caption')
    .eq('tenant_id', tenant.id)
    .eq('kind', 'image')
    .order('created_at', { ascending: false })

  if (mediaError) {
    console.error('Failed to load tenant gallery:', mediaError)
    throw new Error('Failed to load tenant gallery')
  }

  const venue = tenant.venues?.[0]
  const brandColor = tenant.primary_color || '#1f6f43'
  const googleMapsEmbedUrl = typeof venue?.google_maps_embed_url === 'string'
    && /^https:\/\/(www\.)?google\.com\/maps\/embed(?:[/?#]|$)/.test(venue.google_maps_embed_url)
    ? venue.google_maps_embed_url
    : null
  const directionsUrl = venue?.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}`
    : googleMapsEmbedUrl

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3 font-bold text-xl" style={{ color: brandColor }}>
          {settings?.logo_url && (
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-gray-100">
              <Image src={settings.logo_url} alt="" fill sizes="40px" unoptimized className="object-contain" />
            </div>
          )}
          <span>{tenant.name}</span>
        </div>
        <div className="flex gap-4">
          {venue?.phone && (
            <a href={`tel:${venue.phone}`} className="text-gray-600 font-medium hover:text-gray-900 px-4 py-2">
              <span className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call Us</span>
              </span>
            </a>
          )}
          {venue?.whatsapp && (
            <a 
              href={`https://wa.me/${venue.whatsapp}?text=Hi ${tenant.name}, I found you online and would like to inquire about your venue.`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white px-5 py-2 rounded-full font-medium transition-transform hover:scale-105"
              style={{ backgroundColor: '#25D366' }} // Official WhatsApp Green
            >
              Chat on WhatsApp
            </a>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <header
        className="relative isolate overflow-hidden px-6 py-24 text-center text-white"
        style={{ backgroundColor: brandColor }}
      >
        <HeroSlideshow images={media ?? []} />
        <div className="relative z-30 mx-auto max-w-3xl">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-6 tracking-tight">
            {tenant.name}
          </h1>
          <p className="text-xl md:text-2xl font-light mb-10 text-gray-100">
            {settings?.tagline || 'Welcome to our beautiful venue.'}
          </p>
          {venue?.whatsapp && (
            <a 
              href={`https://wa.me/${venue.whatsapp}?text=Hi ${tenant.name}, I'd like to book an event.`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-white text-gray-900 px-8 py-4 rounded-full font-bold text-lg shadow-lg hover:shadow-xl transition-all hover:-translate-y-1"
            >
              Book Your Event Today
            </a>
          )}
        </div>
      </header>

      {/* About Section */}
      <section className="py-20 px-6 max-w-4xl mx-auto text-center">
        <h2 className="text-3xl font-bold mb-6 text-gray-900">About {tenant.name}</h2>
        <p className="text-lg text-gray-600 leading-relaxed">
          {venue?.description || 'We are a premier venue dedicated to making your special events unforgettable. Contact us for more details.'}
        </p>
      </section>

      {/* Placeholder for Features/Rooms */}
      <section className="py-16 bg-white border-y border-gray-200">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-3xl font-bold mb-10 text-center text-gray-900">What We Offer</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-xl bg-gray-50 border border-gray-100 text-center">
              <div className="mb-4 flex justify-center"><Sprout className="h-10 w-10 text-green-700" aria-hidden="true" /></div>
              <h3 className="font-bold text-xl mb-2">Beautiful Gardens</h3>
              <p className="text-gray-600">Lush green spaces perfect for photos and relaxation.</p>
            </div>
            <div className="p-6 rounded-xl bg-gray-50 border border-gray-100 text-center">
              <div className="mb-4 flex justify-center"><CalendarDays className="h-10 w-10 text-green-700" aria-hidden="true" /></div>
              <h3 className="font-bold text-xl mb-2">Event Spaces</h3>
              <p className="text-gray-600">Versatile areas for weddings, parties, and corporate events.</p>
            </div>
            <div className="p-6 rounded-xl bg-gray-50 border border-gray-100 text-center">
              <div className="mb-4 flex justify-center"><UtensilsCrossed className="h-10 w-10 text-green-700" aria-hidden="true" /></div>
              <h3 className="font-bold text-xl mb-2">Dining</h3>
              <p className="text-gray-600">Delicious menus tailored to your occasion.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      {tenant.pricing_items && tenant.pricing_items.length > 0 && (
        <section className="py-20 bg-gray-100">
          <div className="max-w-4xl mx-auto px-6">
            <h2 className="text-3xl font-bold mb-10 text-center text-gray-900">Our Rates</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {tenant.pricing_items.map((item: TenantPricingItem) => (
                <article key={item.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                  {item.image_url && (
                    <div className="relative aspect-[16/10] w-full bg-gray-100">
                      <Image
                        src={item.image_url}
                        alt={item.label}
                        fill
                        sizes="(min-width: 768px) 50vw, 100vw"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-4 p-6">
                    <div>
                    <h3 className="text-lg font-bold text-gray-900">{item.label}</h3>
                    {item.notes && <p className="text-gray-500 text-sm">{item.notes}</p>}
                    </div>
                    <div className="shrink-0 text-xl font-extrabold" style={{ color: brandColor }}>
                      ZMW {item.amount}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {media && media.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="mb-10 text-center text-3xl font-bold text-gray-900">Photo Gallery</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {media.map((image) => (
              <div key={image.id} className="relative aspect-square overflow-hidden rounded-xl shadow-sm">
                <Image
                  src={image.url}
                  alt={image.caption || `Photo of ${tenant.name}`}
                  fill
                  sizes="(min-width: 768px) 33vw, 50vw"
                  unoptimized
                  className="object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-10 text-center text-3xl font-bold text-gray-900">Contacts & Location</h2>
          <div className={`grid gap-8 ${googleMapsEmbedUrl ? 'md:grid-cols-2' : 'mx-auto max-w-2xl'}`}>
            <div className="space-y-5 rounded-2xl border border-gray-200 bg-gray-50 p-6">
              {venue?.phone && (
                <a href={`tel:${venue.phone}`} className="flex items-center gap-3 text-gray-700 hover:text-green-700">
                  <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{venue.phone}</span>
                </a>
              )}
              {venue?.address && (
                <p className="flex items-start gap-3 text-gray-700">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{venue.address}</span>
                </p>
              )}
              {directionsUrl && (
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md px-4 py-2 font-semibold text-white"
                  style={{ backgroundColor: brandColor }}
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>Get Directions</span>
                </a>
              )}
              {venue?.whatsapp && (
                <a
                  href={`https://wa.me/${venue.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-fit items-center gap-2 rounded-md bg-[#25D366] px-4 py-2 font-semibold text-white hover:bg-green-600"
                >
                  Message us on WhatsApp
                </a>
              )}
            </div>
            {googleMapsEmbedUrl && (
              <div className="relative min-h-72 overflow-hidden rounded-2xl border border-gray-200 bg-gray-100">
                <iframe
                  src={googleMapsEmbedUrl}
                  title={`${tenant.name} location on Google Maps`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <footer className="bg-gray-900 px-6 py-8 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} {tenant.name}. Powered by Wanji Technologies.
      </footer>
    </div>
  )
}