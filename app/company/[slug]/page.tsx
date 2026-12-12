import Link from 'next/link'
import { notFound } from 'next/navigation'
import CompanyFooter from '@/components/company-footer'

const companyPages: Record<string, { title: string; description: string }> = {
  'about-us': {
    title: 'About Wanji Technologies',
    description: 'More about Wanji Technologies and our work will be shared here soon.',
  },
  'terms-and-conditions': {
    title: 'Terms & Conditions',
    description: 'Our terms and conditions are being prepared. Please check back soon for the complete details.',
  },
  contacts: {
    title: 'Contacts',
    description: 'Company contact information will be published here soon.',
  },
  support: {
    title: 'Support',
    description: 'Support resources and contact information will be published here soon.',
  },
}

export default async function CompanyInfoPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const page = companyPages[slug]

  if (!page) notFound()

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white px-6 py-5">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="text-lg font-bold text-green-800">
            Wanji Technologies
          </Link>
          <Link href="/" className="text-sm font-medium text-gray-600 hover:text-green-800">
            Back to gardens
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-20">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-green-700">
          Wanji Technologies
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-gray-900">{page.title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-gray-600">{page.description}</p>
      </main>
      <CompanyFooter />
    </div>
  )
}
