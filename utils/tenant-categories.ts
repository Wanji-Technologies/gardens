export const tenantCategoryOptions = [
  { value: 'gardens', label: 'Gardens' },
  { value: 'parks', label: 'Parks' },
  { value: 'recreation', label: 'Recreation' },
  { value: 'hotels', label: 'Hotels' },
  { value: 'event-venues', label: 'Event Venues' },
  { value: 'resorts', label: 'Resorts' },
] as const

export type TenantCategory = (typeof tenantCategoryOptions)[number]['value']

export function isTenantCategory(value: string): value is TenantCategory {
  return tenantCategoryOptions.some((category) => category.value === value)
}
