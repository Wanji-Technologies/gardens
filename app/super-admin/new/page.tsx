'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createTenant } from '../actions'
import Link from 'next/link'

export default function NewGardenPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    
    const formData = new FormData(e.currentTarget)
    const result = await createTenant(formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push('/super-admin')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-xl mx-auto bg-white rounded-lg shadow p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Onboard New Garden</h1>
          <Link href="/super-admin" className="text-gray-500 hover:text-gray-900">Cancel</Link>
        </div>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Garden Name</label>
            <input 
              name="name" 
              required 
              placeholder="e.g. Mitengo Gardens"
              className="w-full px-3 py-2 border rounded-md" 
            />
          </div>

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
            {loading ? 'Creating...' : 'Create Garden'}
          </button>
        </form>
      </div>
    </div>
  )
}