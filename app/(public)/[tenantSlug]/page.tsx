import { getTenantBySlug } from '@/utils/get-tenant'
import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import Image from 'next/image'
import { CalendarDays, MapPin, Phone, Sprout, UtensilsCrossed } from 'lucide-react'

export default async function TenantHomePage({ 
  params 
}: { 
  params: Promise<{ tenantSlug: string }> 
}) {
  const resolvedParams = await params
  const tenant = await getTenantBySlug(resolvedParams.tenantSlug)
  
  if (!tenant) notFound()

  const supabase = await createClient()
  const { data: media, error: mediaError } = await supabase
    .from('media')
    .select('id, url, caption')
    .eq('tenant_id', tenant.id)
    .eq('kind', 'image')
    .order('created_at', { ascending: false })
    .limit(6)

  if (mediaError) {
    console.error('Failed to load tenant gallery:', mediaError)
    throw new Error('Failed to load tenant gallery')
  }

  const venue = tenant.venues?.[0]
  const settings = tenant.site_settings?.[0]
  const brandColor = tenant.primary_color || '#1f6f43'
  const heroImage = media?.[0]?.url

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="font-bold text-xl" style={{ color: brandColor }}>
          {tenant.name}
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
        className="relative bg-cover bg-center px-6 py-24 text-center text-white"
        style={{ 
          backgroundColor: brandColor,
          backgroundImage: heroImage
            ? `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.7)), url("${heroImage}")`
            : 'linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.6))'
        }}
      >
        <div className="max-w-3xl mx-auto relative z-10">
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
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              {tenant.pricing_items.map((item: any, index: number) => (
                <div key={item.id} className={`flex justify-between items-center p-6 ${index !== tenant.pricing_items.length - 1 ? 'border-b border-gray-100' : ''}`}>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{item.label}</h3>
                    {item.notes && <p className="text-gray-500 text-sm">{item.notes}</p>}
                  </div>
                  <div className="text-xl font-extrabold" style={{ color: brandColor }}>
                    ZMW {item.amount}
                  </div>
                </div>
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

      {/* Footer / Contact */}
      <footer className="bg-gray-900 text-white py-16 px-6 text-center">
        <h2 className="text-2xl font-bold mb-6">Get in Touch</h2>
        <div className="flex flex-col md:flex-row justify-center items-center gap-6 mb-8">
          {venue?.phone && (
            <a href={`tel:${venue.phone}`} className="flex items-center gap-2 hover:text-green-400 transition-colors">
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>{venue.phone}</span>
            </a>
          )}
          {venue?.address && (
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{venue.address}</span>
            </span>
          )}
        </div>
        
        {venue?.whatsapp && (
          <a 
            href={`https://wa.me/${venue.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block bg-[#25D366] text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-green-500 transition-colors"
          >
            Message us on WhatsApp
          </a>
        )}
        
        <div className="mt-12 text-sm text-gray-500">
          © {new Date().getFullYear()} {tenant.name}. Powered by Wanji Technologies.
        </div>
      </footer>
    </div>
  )
}