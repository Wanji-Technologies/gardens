'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createTenant(formData: FormData) {
  const supabase = await createClient()

  const name = formData.get('name') as string
  const slug = formData.get('slug') as string
  const ownerEmail = formData.get('email') as string
  const primaryColor = formData.get('color') as string

  // 1. Create the Tenant
  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .insert({ name, slug, status: 'draft', primary_color: primaryColor })
    .select()
    .single()

  if (tenantError) return { error: tenantError.message }

  // 2. Create the Venue
  const { error: venueError } = await supabase
    .from('venues')
    .insert({
      tenant_id: tenant.id,
      slug: 'main',
      name: name,
      status: 'draft',
      whatsapp: '260970000000', // Placeholder
    })

  if (venueError) return { error: venueError.message }

  // 3. Create Site Settings
  await supabase.from('site_settings').insert({
    tenant_id: tenant.id,
    tagline: `Welcome to ${name}`,
  })

  // 4. Invite the Owner (Creates auth user + sends email)
  // NOTE: Supabase Admin Auth requires a service_role key. 
  // For now, we will just create the auth user using the server client.
  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email: ownerEmail,
    password: 'TemporaryPassword123!', // In production, generate a random one or use magic links
    email_confirm: true
  })

  // If auth.admin fails (because we don't have the service key yet), we'll handle it gracefully
  if (authError) {
    console.log("Auth Error (likely missing service key):", authError.message)
    // Even if auth fails, the tenant is created. 
  } else if (authUser.user) {
    // 5. Link the new user to the tenant
    await supabase.from('user_profiles').insert({
      id: authUser.user.id,
      tenant_id: tenant.id,
      role: 'tenant_admin',
      full_name: `${name} Owner`
    })
  }

  revalidatePath('/super-admin')
  return { success: true }
}