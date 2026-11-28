'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'

export default function LoginPage() {
  const [rememberInitialized, setRememberInitialized] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const rememberedEmail = window.localStorage.getItem('gardens-admin-remembered-email')
    if (rememberedEmail) {
      // Browser storage is only available after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEmail(rememberedEmail)
      setRememberMe(true)
    }
    setRememberInitialized(true)
  }, [])

  useEffect(() => {
    if (!rememberInitialized) return

    if (rememberMe && email) {
      window.localStorage.setItem('gardens-admin-remembered-email', email)
    } else {
      window.localStorage.removeItem('gardens-admin-remembered-email')
    }
  }, [email, rememberInitialized, rememberMe])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      // Check role to decide where to redirect
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('role')
          .eq('id', user.id)
          .single()
          
        if (profile?.role === 'super_admin') {
          router.push('/super-admin')
        } else {
          router.push('/admin')
        }
        router.refresh()
      }
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#1d3158] px-5 py-10">
      <section className="w-full max-w-[820px]">
        <div className="grid min-h-[500px] grid-cols-1 overflow-hidden rounded-[24px] border border-white/60 bg-white shadow-[0_22px_45px_rgba(7,18,42,0.28)] md:grid-cols-[43%_57%]">
          <aside
            className="relative hidden min-h-[500px] flex-col justify-end overflow-hidden px-11 pb-12 text-white md:flex"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(54,69,171,0.55) 0%, rgba(104,76,166,0.35) 43%, rgba(244,135,134,0.68) 82%, rgba(38,67,91,0.15) 100%), url("/login-mountains.jpg")',
              backgroundPosition: 'center',
              backgroundSize: 'cover',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-[#3d4fa3]/20 via-transparent to-[#ec739d]/35" />
            <div className="relative">
              <h2 className="text-[42px] font-extrabold leading-[1.08] tracking-[-0.04em]">
                Welcome
                <br />
                Back!
              </h2>
              <p className="mt-5 max-w-[210px] text-[16px] font-medium leading-[1.45] text-white/95">
                Login to access
                <br />
                your dashboard
              </p>
            </div>
          </aside>

          <div className="flex min-h-[500px] flex-col justify-center px-7 py-10 sm:px-12 md:px-[48px]">
            <div className="mx-auto w-full max-w-[340px]">
              <h1 className="text-[29px] font-extrabold leading-tight tracking-[-0.03em] text-[#1d1d22]">
                Sign In
              </h1>
              <p className="mt-1.5 text-[14px] font-medium text-[#555964]">
                Enter your account details
              </p>

              {error && (
                <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-7 space-y-[18px]">
                <label className="flex h-[52px] items-center gap-3 rounded-[10px] border border-[#dfe3e8] bg-white px-4 shadow-[0_1px_2px_rgba(18,38,63,0.08)] focus-within:border-[#0b66df] focus-within:ring-2 focus-within:ring-[#0b66df]/10">
                  <Mail className="h-[20px] w-[20px] text-[#111827]" strokeWidth={1.8} aria-hidden="true" />
                  <span className="sr-only">Email address</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="min-w-0 flex-1 border-0 bg-transparent text-[14px] text-[#1d1d22] outline-none placeholder:text-[#747986]"
                    placeholder="Email address"
                  />
                </label>

                <label className="flex h-[52px] items-center gap-3 rounded-[10px] border border-[#dfe3e8] bg-white px-4 shadow-[0_1px_2px_rgba(18,38,63,0.08)] focus-within:border-[#0b66df] focus-within:ring-2 focus-within:ring-[#0b66df]/10">
                  <LockKeyhole className="h-[20px] w-[20px] text-[#111827]" strokeWidth={1.8} aria-hidden="true" />
                  <span className="sr-only">Password</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="min-w-0 flex-1 border-0 bg-transparent text-[14px] text-[#1d1d22] outline-none placeholder:text-[#747986]"
                    placeholder="Password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="flex h-8 w-8 items-center justify-center text-[#111827]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-[20px] w-[20px]" strokeWidth={1.8} />
                    ) : (
                      <Eye className="h-[20px] w-[20px]" strokeWidth={1.8} />
                    )}
                  </button>
                </label>

                <div className="flex items-center justify-between text-[12px]">
                  <label className="flex cursor-pointer items-center gap-2 text-[#1d1d22]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-[15px] w-[15px] rounded border-[#8b929e] accent-[#0879db]"
                    />
                    <span className="font-semibold">Remember me</span>
                  </label>
                  <a
                    href="#"
                    onClick={(event) => event.preventDefault()}
                    className="font-semibold text-[#0879db] hover:text-[#075fb2]"
                  >
                    Forgot password?
                  </a>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="h-[52px] w-full cursor-pointer rounded-[10px] bg-[#0879df] text-[15px] font-bold text-white shadow-[0_7px_16px_rgba(8,121,223,0.18)] transition-colors hover:bg-[#066bc4] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}