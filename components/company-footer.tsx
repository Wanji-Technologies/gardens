import Link from 'next/link'

const companyLinks = [
  { label: 'About Us', href: '/company/about-us' },
  { label: 'Ts & Cs', href: '/company/terms-and-conditions' },
  { label: 'Contacts', href: '/company/contacts' },
  { label: 'Support', href: '/company/support' },
]

export default function CompanyFooter() {
  return (
    <footer className="border-t border-green-900/10 bg-[#071d18] px-6 py-8 text-green-100">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
        <p className="text-sm">
          © {new Date().getFullYear()} Wanji Technologies. All rights reserved.
        </p>
        <nav aria-label="Wanji Technologies" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          {companyLinks.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-white hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
