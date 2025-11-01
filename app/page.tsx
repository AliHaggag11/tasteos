import { redirect } from 'next/navigation'
import { getUser } from '@/lib/utils/auth'

export default async function HomePage() {
  const user = await getUser()
  
  // Don't redirect here - let users see the landing page even if logged in
  // The dashboard is at /app

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-gray-950">
      {/* Navigation */}
      <nav className="border-b border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                TasteOS
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="/login"
                className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Login
              </a>
              <a
                href="/signup"
                className="rounded-lg bg-gradient-to-r from-orange-600 to-red-600 px-4 py-2 text-sm font-medium text-white hover:from-orange-700 hover:to-red-700"
              >
                Get Started
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-5xl font-bold tracking-tight sm:text-6xl md:text-7xl">
            The Smart F&B
            <br />
            <span className="bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              Operating System
            </span>
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600 dark:text-gray-400">
            A unified SaaS platform for restaurants, cafés, and food trucks that combines 
            smart menus, order automation, AI insights, loyalty programs, and real-time 
            customer feedback — all in one sleek system.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <a
              href="/signup"
              className="rounded-lg bg-gradient-to-r from-orange-600 to-red-600 px-8 py-3 text-base font-semibold text-white shadow-lg hover:from-orange-700 hover:to-red-700"
            >
              Start Free Trial
            </a>
            <a
              href="#features"
              className="rounded-lg border border-gray-300 px-8 py-3 text-base font-semibold hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900"
            >
              View Features
            </a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="border-t border-gray-200 bg-gray-50 py-24 dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h3 className="text-3xl font-bold tracking-tight">
              9 Powerful Modules
            </h3>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">
              Everything you need to run your F&B business
            </p>
          </div>
          
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: 'Smart QR Menus', description: 'Modern, multilingual digital menus with beautiful layouts' },
              { title: 'Instant Ordering', description: 'Customers order and pay directly from their phone' },
              { title: 'AI Menu Insights', description: 'Auto-learn from ordering trends and optimize performance' },
              { title: 'AI Recommender', description: 'Suggest dishes in real-time based on customer preferences' },
              { title: 'Loyalty System', description: 'Digital loyalty cards with automated point tracking' },
              { title: 'Auto-Inventory', description: 'Track ingredients and get low stock notifications' },
              { title: 'Multi-Branch', description: 'Manage all branches from one unified dashboard' },
              { title: 'Marketing Automation', description: 'Send targeted offers via WhatsApp, SMS, or email' },
              { title: 'Feedback Wall', description: 'Public reviews with AI sentiment analysis' },
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md dark:border-gray-800 dark:bg-gray-950"
              >
                <h4 className="text-lg font-semibold">{feature.title}</h4>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="border-t border-gray-200 py-24 dark:border-gray-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h3 className="text-3xl font-bold tracking-tight">Simple Pricing</h3>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">
              Choose the plan that works for you
            </p>
          </div>
          
          <div className="mt-16 grid gap-8 lg:grid-cols-3">
            {[
              { 
                name: 'Starter', 
                price: 29, 
                description: 'Perfect for small cafés and food trucks',
                features: ['Menu + Orders', 'Basic Feedback', 'Single Branch']
              },
              { 
                name: 'Pro', 
                price: 79, 
                description: 'Ideal for restaurants',
                features: ['Everything in Starter', 'AI Insights', 'Loyalty Program', 'Feedback Wall', 'Multi-Branch']
              },
              { 
                name: 'Premium', 
                price: 149, 
                description: 'Best for chains and franchises',
                features: ['Everything in Pro', 'Marketing Automation', 'Auto-Inventory', 'AI Recommender', 'Priority Support']
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-xl border p-8 ${
                  plan.name === 'Pro'
                    ? 'border-orange-500 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950 dark:to-red-950'
                    : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950'
                }`}
              >
                <h4 className="text-xl font-bold">{plan.name}</h4>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  {plan.description}
                </p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-5xl font-bold">${plan.price}</span>
                  <span className="text-gray-600 dark:text-gray-400">/month</span>
                </div>
                <ul className="mt-8 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <svg className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href="/signup"
                  className={`mt-8 block rounded-lg text-center py-2 font-semibold ${
                    plan.name === 'Pro'
                      ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white hover:from-orange-700 hover:to-red-700'
                      : 'border border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900'
                  }`}
                >
                  Get Started
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-gray-50 py-12 dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              © 2025 TasteOS. All rights reserved.
            </p>
            <div className="flex gap-6">
              <a href="#" className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">
                Privacy
              </a>
              <a href="#" className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">
                Terms
              </a>
              <a href="#" className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100">
                Contact
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

