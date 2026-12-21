'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/utils/supabase/admin'
import { isTenantCategory } from '@/utils/tenant-categories'

export async function createTenant(formData: FormData) {
  const supabase = await createClient()

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) return { error: 'You must be signed in to create a destination.' }

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) {
    console.error('Failed to verify destination creator permissions:', profileError)
    return { error: 'Could not verify your permissions. Please try again.' }
  }
  if (profile?.role !== 'super_admin') return { error: 'Only super admins can create destinations.' }

  const name = String(formData.get('name') ?? '').trim()
  const slug = String(formData.get('slug') ?? '').trim()
  const ownerEmail = String(formData.get('email') ?? '').trim()
  const primaryColor = String(formData.get('color') ?? '')
  const submittedCategories = formData.getAll('categories')
  const categories = [...new Set(submittedCategories.filter(
    (category): category is string => typeof category === 'string' && isTenantCategory(category)
  ))]

  if (!name || !slug || !ownerEmail) return { error: 'Name, URL slug, and owner email are required.' }
  if (categories.length === 0 || categories.length !== submittedCategories.length) {
    return { error: 'Choose at least one valid destination category.' }
  }

  // 1. Create the Tenant
  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .insert({ name, slug, status: 'draft', primary_color: primaryColor, categories })
    .select()
    .single()

  if (tenantError) return { error: `Failed to create destination: ${tenantError.message}` }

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

  if (venueError) return { error: `Destination was created, but its primary venue could not be created: ${venueError.message}` }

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
    return { error: `Destination created, but owner login could not be configured: ${message}` }
  }

  const tempPassword = Math.random().toString(36).slice(-8) + 'Aa1!'

  const { data: authUser, error: authError } = await adminSupabase.auth.admin.createUser({
    email: ownerEmail,
    password: tempPassword,
    email_confirm: true
  })

  if (authError) {
    console.error('Auth Error:', authError.message)
    return { error: `Destination created, but failed to create owner login: ${authError.message}` }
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
      return { error: `Owner created, but failed to link the destination profile: ${profileError.message}` }
    }

    revalidatePath('/super-admin')
    return { success: true, password: tempPassword }
  }

  revalidatePath('/super-admin')
  return { error: 'Destination created, but no owner account was returned.' }
}