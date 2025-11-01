'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'

export default function PaymentSettingsPage() {
  const [credentials, setCredentials] = useState({
    api_key: '',
    secret_key: '',
    hmac_key: '',
    public_key: '',
    card_integration_id: '',
    wallet_integration_id: '',
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const response = await fetch('/api/settings/payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: credentials.api_key,
          secret_key: credentials.secret_key,
          hmac_key: credentials.hmac_key,
          public_key: credentials.public_key,
          integration_ids: {
            card: credentials.card_integration_id ? parseInt(credentials.card_integration_id) : undefined,
            wallet: credentials.wallet_integration_id ? parseInt(credentials.wallet_integration_id) : undefined,
          },
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setMessage('Credentials saved successfully!')
        setCredentials({
          api_key: '',
          secret_key: '',
          hmac_key: '',
          public_key: '',
          card_integration_id: '',
          wallet_integration_id: '',
        })
      } else {
        setMessage(data.error || 'Failed to save credentials')
      }
    } catch (error) {
      setMessage('An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <nav className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link href="/app" className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              TasteOS
            </Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Payment Settings</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Configure your Paymob payment credentials
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Paymob Integration</CardTitle>
            <CardDescription>
              Connect your Paymob account to accept payments. Get your credentials from{' '}
              <a href="https://developers.paymob.com/hub/egypt" target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:underline">
                Paymob Dashboard
              </a>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="api_key">API Key</Label>
                <Input
                  id="api_key"
                  type="password"
                  value={credentials.api_key}
                  onChange={(e) => setCredentials({ ...credentials, api_key: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="secret_key">Secret Key</Label>
                <Input
                  id="secret_key"
                  type="password"
                  value={credentials.secret_key}
                  onChange={(e) => setCredentials({ ...credentials, secret_key: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="hmac_key">HMAC Key</Label>
                <Input
                  id="hmac_key"
                  type="password"
                  value={credentials.hmac_key}
                  onChange={(e) => setCredentials({ ...credentials, hmac_key: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="public_key">Public Key</Label>
                <Input
                  id="public_key"
                  type="text"
                  value={credentials.public_key}
                  onChange={(e) => setCredentials({ ...credentials, public_key: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="card_integration_id">Card Integration ID</Label>
                <Input
                  id="card_integration_id"
                  type="number"
                  value={credentials.card_integration_id}
                  onChange={(e) => setCredentials({ ...credentials, card_integration_id: e.target.value })}
                  placeholder="Optional"
                />
              </div>

              <div>
                <Label htmlFor="wallet_integration_id">Wallet Integration ID</Label>
                <Input
                  id="wallet_integration_id"
                  type="number"
                  value={credentials.wallet_integration_id}
                  onChange={(e) => setCredentials({ ...credentials, wallet_integration_id: e.target.value })}
                  placeholder="Optional"
                />
              </div>

              {message && (
                <div className={`rounded-lg p-4 ${message.includes('success') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                  {message}
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'Saving...' : 'Save Credentials'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

