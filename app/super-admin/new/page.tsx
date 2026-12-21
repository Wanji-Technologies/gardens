'use client'

import { useState } from 'react'
import { createTenant } from '../actions'
import Link from 'next/link'
import { CheckCircle2, LoaderCircle, Plus } from 'lucide-react'
import { tenantCategoryOptions } from '@/utils/tenant-categories'

export default function NewTenantPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successData, setSuccessData] = useState<{ email: string, password: string } | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    
    const formData = new FormData(e.currentTarget)
    const result = await createTenant(formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else if (result.success && result.password) {
      setSuccessData({ email: formData.get('email') as string, password: result.password })
    }
  }

  if (successData) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow p-8 text-center">
          <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-green-600" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Destination Created!</h1>
          <p className="text-gray-600 mb-6">The owner account has been generated. Copy these details and send them to the client:</p>

          <div className="bg-gray-100 p-4 rounded-lg text-left mb-6 font-mono text-sm border border-gray-200">
            <p><strong className="text-gray-900">Email:</strong> {successData.email}</p>
            <p className="mt-2"><strong className="text-gray-900">Password:</strong> {successData.password}</p>
          </div>

          <Link href="/super-admin" className="block w-full bg-green-600 text-white py-2 rounded-md font-medium hover:bg-green-700">
            Back to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-xl mx-auto bg-white rounded-lg shadow p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Create a Destination</h1>
          <Link href="/super-admin" className="text-gray-500 hover:text-gray-900">Cancel</Link>
        </div>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Destination Name</label>
            <input 
              name="name" 
              required 
              placeholder="e.g. Mitengo Gardens or Kafue Lodge"
              className="w-full px-3 py-2 border rounded-md" 
            />
          </div>

          <fieldset>
            <legend className="mb-1 block text-sm font-medium text-gray-700">Destination Categories</legend>
            <p className="mb-3 text-xs text-gray-500">Choose every category that applies. These help visitors find this destination.</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {tenantCategoryOptions.map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    name="categories"
                    value={value}
                    className="h-4 w-4 rounded border-gray-300 text-green-700 focus:ring-green-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">URL Slug</label>
            <input 
              name="slug" 
              required 
              placeholder="e.g. mitengo-gardens"
              className="w-full px-3 py-2 border rounded-md" 
            />
            <p className="text-xs text-gray-500 mt-1">This will be the public URL: yoursite.com/slug</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Owner Email</label>
            <input 
              name="email" 
              type="email" 
              required 
              placeholder="owner@example.com"
              className="w-full px-3 py-2 border rounded-md" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Brand Color</label>
            <input 
              name="color" 
              type="color" 
              defaultValue="#1f6f43"
              className="w-full h-10 border rounded-md cursor-pointer" 
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-md font-medium transition-colors disabled:opacity-50"
          >
            {loading ? (
              <span className="inline-flex items-center justify-center gap-2">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Creating...</span>
              </span>
            ) : (
              <span className="inline-flex items-center justify-center gap-2">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Destination</span>
              </span>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}