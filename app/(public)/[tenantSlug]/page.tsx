import { getTenantBySlug } from '@/utils/get-tenant'
import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import Image from 'next/image'
import { MapPin, MessageCircleMore, Phone } from 'lucide-react'
import HeroSlideshow from './hero-slideshow'
import PhotoGallery from './photo-gallery'

type TenantPricingItem = {
  id: string
  label: string
  amount: number
  notes: string | null
  image_url: string | null
}

function getWhatsAppUrl(number: string | null | undefined, message: string) {
  const formattedNumber = number?.replace(/\D/g, '')
  return formattedNumber
    ? `https://wa.me/${formattedNumber}?text=${encodeURIComponent(message)}`
    : null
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
  const description = typeof venue?.description === 'string' ? venue.description.trim() : ''
  const tagline = typeof settings?.tagline === 'string' ? settings.tagline.trim() : ''
  const whatsappUrl = getWhatsAppUrl(
    venue?.whatsapp,
    `Hi ${tenant.name}, I'm interested in booking an event. Could you share your availability and details?`
  )
  const googleMapsEmbedUrl = typeof venue?.google_maps_embed_url === 'string'
    && /^https:\/\/(www\.)?google\.com\/maps\/embed(?:[/?#]|$)/.test(venue.google_maps_embed_url)
    ? venue.google_maps_embed_url
    : null
  const locationQuery = [venue?.address, venue?.city].filter(Boolean).join(', ')
  const directionsUrl = locationQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationQuery)}`
    : googleMapsEmbedUrl
  const hasPricing = Boolean(tenant.pricing_items?.length)
  const hasGallery = Boolean(media?.length)
  const hasContactDetails = Boolean(venue?.city || venue?.address || venue?.phone || whatsappUrl || directionsUrl)
  const sectionLinks: { label: string; href: string }[] = []
  if (description) sectionLinks.push({ label: 'About', href: '#about' })
  if (hasPricing) sectionLinks.push({ label: 'Rates', href: '#rates' })
  if (hasGallery) sectionLinks.push({ label: 'Gallery', href: '#gallery' })
  if (hasContactDetails) sectionLinks.push({ label: 'Contacts & Location', href: '#contact' })

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      
      {/* Navigation */}
      <nav aria-label="Garden navigation" className="sticky top-0 z-50 border-b border-gray-200 bg-white px-4 py-3 shadow-sm sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-3 sm:gap-x-4 lg:flex-nowrap">
          <div className="flex shrink-0 items-center gap-1.5 font-bold text-base sm:gap-3 sm:text-xl" style={{ color: brandColor }}>
            {settings?.logo_url && (
              <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full bg-gray-100 sm:h-10 sm:w-10">
                <Image src={settings.logo_url} alt="" fill sizes="(min-width: 640px) 40px, 28px" unoptimized className="object-contain" />
              </div>
            )}
            <span className="max-w-[36vw] truncate sm:max-w-none">{tenant.name}</span>
          </div>
          {sectionLinks.length > 0 && (
            <div className="hidden min-w-0 flex-1 justify-center gap-4 text-sm font-medium text-gray-600 lg:flex xl:gap-6">
              {sectionLinks.map((link) => (
                <a key={link.href} href={link.href} className="flex min-h-11 items-center whitespace-nowrap hover:text-green-700">
                  {link.label}
                </a>
              ))}
            </div>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {venue?.phone && (
              <a href={`tel:${venue.phone}`} aria-label={`Call ${tenant.name}`} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-gray-200 px-2 py-2 text-sm font-medium text-gray-700 hover:border-gray-400 sm:px-3">
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Call</span>
              </a>
            )}
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Message ${tenant.name} on WhatsApp`}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-full px-0 py-2 text-xs font-semibold text-white sm:min-w-0 sm:px-4 sm:text-sm"
                style={{ backgroundColor: '#25D366' }}
              >
                <MessageCircleMore className="h-5 w-5 sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>
            )}
          </div>
        </div>
        {sectionLinks.length > 0 && (
          <div className="mx-auto mt-2 max-w-7xl lg:hidden">
            <div className="flex flex-wrap gap-x-4 text-xs font-medium text-gray-600 sm:text-sm">
              {sectionLinks.map((link) => (
                <a key={link.href} href={link.href} className="flex min-h-11 items-center whitespace-nowrap hover:text-green-700">
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <header
        id="top"
        className="relative isolate overflow-hidden px-6 py-24 text-center text-white md:py-28"
        style={{ backgroundColor: brandColor }}
      >
        <HeroSlideshow images={media ?? []} />
        <div className="relative z-30 mx-auto max-w-3xl">
          {venue?.city && (
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-black/30 px-4 py-2 text-sm font-medium text-white">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {venue.city}
            </p>
          )}
          <h1 className="mb-6 text-5xl font-extrabold tracking-tight md:text-6xl">
            {tenant.name}
          </h1>
          {tagline && (
            <p className="mb-10 text-xl font-light text-gray-100 md:text-2xl">
              {tagline}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-white px-7 py-3.5 text-base font-bold text-gray-900 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                Ask about availability
              </a>
            ) : venue?.phone ? (
              <a
                href={`tel:${venue.phone}`}
                aria-label={`Call ${tenant.name}`}
                className="rounded-full bg-white px-7 py-3.5 text-base font-bold text-gray-900 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                Call to inquire
              </a>
            ) : null}
            {hasPricing && (
              <a href="#rates" className="rounded-full border border-white/70 px-7 py-3.5 text-base font-semibold text-white transition hover:bg-white/10">
                View rates
              </a>
            )}
          </div>
        </div>
      </header>

      {description && (
        <section id="about" className="mx-auto max-w-4xl scroll-mt-32 px-6 py-16 text-center md:py-20">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-green-700">About the garden</p>
          <h2 className="mb-6 text-3xl font-bold text-gray-900">About {tenant.name}</h2>
          <p className="whitespace-pre-line text-lg leading-relaxed text-gray-600">{description}</p>
        </section>
      )}

      {hasPricing && (
        <section id="rates" className="scroll-mt-32 bg-gray-100 px-6 py-16 md:py-20">
          <div className="mx-auto max-w-5xl">
            <div className="mb-10 text-center">
              <h2 className="text-3xl font-bold text-gray-900">Rates & Packages</h2>
              <p className="mt-3 text-gray-600">
                Pricing is provided by {tenant.name}. Contact the garden to confirm availability and what each rate includes.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {tenant.pricing_items.map((item: TenantPricingItem) => {
                const rateWhatsAppUrl = whatsappUrl
                  ? getWhatsAppUrl(venue?.whatsapp, `Hi ${tenant.name}, could you tell me more about ${item.label} and its availability?`)
                  : null

                return (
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
                    <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{item.label}</h3>
                        {item.notes ? (
                          <p className="mt-1 text-sm leading-relaxed text-gray-600">{item.notes}</p>
                        ) : (
                          <p className="mt-1 text-sm text-gray-500">Contact the garden to confirm what is included.</p>
                        )}
                        {rateWhatsAppUrl && (
                          <a
                            href={rateWhatsAppUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-4 inline-flex text-sm font-semibold text-green-700 hover:underline"
                          >
                            Ask about this rate
                          </a>
                        )}
                      </div>
                      <p className="shrink-0 text-xl font-extrabold" style={{ color: brandColor }}>
                        ZMW {new Intl.NumberFormat('en-ZM', { maximumFractionDigits: 2 }).format(item.amount)}
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {hasGallery && <PhotoGallery images={media ?? []} tenantName={tenant.name} />}

      {hasContactDetails && (
        <section id="contact" className="scroll-mt-32 bg-white px-6 py-16 md:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 text-center">
              <h2 className="text-3xl font-bold text-gray-900">Plan your visit</h2>
              <p className="mt-3 text-gray-600">Contact {tenant.name} to ask about your event or arrange a visit.</p>
            </div>
            <div className={`grid gap-8 ${googleMapsEmbedUrl ? 'md:grid-cols-2' : 'mx-auto max-w-2xl'}`}>
              <div className="space-y-5 rounded-2xl border border-gray-200 bg-gray-50 p-6">
                {venue?.city && (
                  <p className="flex items-start gap-3 text-gray-700">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{venue.city}</span>
                  </p>
                )}
                {venue?.address && (
                  <p className="flex items-start gap-3 text-gray-700">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{venue.address}</span>
                  </p>
                )}
                {venue?.phone && (
                  <a href={`tel:${venue.phone}`} className="flex items-center gap-3 text-gray-700 hover:text-green-700">
                    <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{venue.phone}</span>
                  </a>
                )}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center rounded-full px-5 py-3 font-semibold text-white"
                    style={{ backgroundColor: '#25D366' }}
                  >
                    Message {tenant.name} on WhatsApp
                  </a>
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
      )}

      <footer className="bg-gray-900 px-6 py-8 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} {tenant.name}. Powered by Wanji Technologies.
      </footer>
    </div>
  )
}