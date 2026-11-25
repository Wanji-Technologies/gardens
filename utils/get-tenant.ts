import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'

export async function getTenantBySlug(slug: string) {
  const supabase = await createClient()

  // Fetch the tenant and their venue data
  const { data: tenant, error } = await supabase
    .from('tenants')
    .select(`
      *,
      venues (*),
      site_settings (*),
      pricing_items (*)
    `)
    .eq('slug', slug)
    .eq('status', 'published')
    .single()

  // This will print in your VS Code terminal so we can see what happened
  if (error) {
    console.log("Supabase Query Error:", error.message)
  }

  if (error || !tenant) {
    notFound() // Triggers the Next.js 404 page
  }

  return tenant
}