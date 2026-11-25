'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/utils/supabase/admin'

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

  // 4. Invite the Owner using the Admin Client
  let adminSupabase
  try {
    adminSupabase = createAdminClient()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Service role configuration is missing'
    console.error('Admin Client Error:', message)
    return { error: `Garden created, but owner login could not be configured: ${message}` }
  }

  const tempPassword = Math.random().toString(36).slice(-8) + 'Aa1!'

  const { data: authUser, error: authError } = await adminSupabase.auth.admin.createUser({
    email: ownerEmail,
    password: tempPassword,
    email_confirm: true
  })

  if (authError) {
    console.error('Auth Error:', authError.message)
    return { error: `Garden created, but failed to create owner login: ${authError.message}` }
  }

  if (authUser.user) {
    // 5. Link the new user to the tenant
    const { error: profileError } = await supabase.from('user_profiles').insert({
      id: authUser.user.id,
      tenant_id: tenant.id,
      role: 'tenant_admin',
      full_name: `${name} Owner`
    })

    if (profileError) {
      console.error('Profile Error:', profileError.message)
      return { error: `Owner created, but failed to link profile: ${profileError.message}` }
    }

    revalidatePath('/super-admin')
    return { success: true, password: tempPassword }
  }

  revalidatePath('/super-admin')
  return { error: 'Garden created, but no owner account was returned.' }
}