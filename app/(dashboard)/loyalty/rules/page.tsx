'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Plus, Edit, Trash2, Check } from 'lucide-react'

interface LoyaltyRule {
  id: string
  name: string
  points_per_dollar: number
  visit_threshold?: number
  visit_reward?: string
  tier_thresholds?: Record<string, number>
  point_expiry_days?: number
  is_active: boolean
}

export default function LoyaltyRulesPage() {
  const [rules, setRules] = useState<LoyaltyRule[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    points_per_dollar: 1,
    visit_threshold: '',
    visit_reward: '',
    point_expiry_days: '',
    is_active: true,
  })

  useEffect(() => {
    fetchRules()
  }, [])

  async function fetchRules() {
    setLoading(true)
    try {
      const res = await fetch('/api/loyalty/rules')
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to load loyalty rules')
        return
      }

      setRules(data.rules || [])
      setError('')
    } catch (error) {
      console.error('Error fetching rules:', error)
      setError('Failed to load loyalty rules. Please refresh.')
    } finally {
      setLoading(false)
    }
  }

  async function createRule() {
    if (!formData.name.trim()) {
      setError('Rule name is required')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/loyalty/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          points_per_dollar: Number(formData.points_per_dollar),
          visit_threshold: formData.visit_threshold ? Number(formData.visit_threshold) : undefined,
          visit_reward: formData.visit_reward.trim() || undefined,
          point_expiry_days: formData.point_expiry_days ? Number(formData.point_expiry_days) : undefined,
          is_active: formData.is_active,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        fetchRules()
        resetForm()
      } else {
        setError(data.error || 'Failed to create rule')
      }
    } catch (error) {
      console.error('Error creating rule:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function updateRule(id: string) {
    if (!formData.name.trim()) {
      setError('Rule name is required')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/loyalty/rules', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          name: formData.name.trim(),
          points_per_dollar: Number(formData.points_per_dollar),
          visit_threshold: formData.visit_threshold ? Number(formData.visit_threshold) : undefined,
          visit_reward: formData.visit_reward.trim() || undefined,
          point_expiry_days: formData.point_expiry_days ? Number(formData.point_expiry_days) : undefined,
          is_active: formData.is_active,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        fetchRules()
        setEditingId(null)
        resetForm()
      } else {
        setError(data.error || 'Failed to update rule')
      }
    } catch (error) {
      console.error('Error updating rule:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      points_per_dollar: 1,
      visit_threshold: '',
      visit_reward: '',
      point_expiry_days: '',
      is_active: true,
    })
    setError('')
    setShowForm(false)
    setEditingId(null)
  }

  function startEdit(rule: LoyaltyRule) {
    setFormData({
      name: rule.name,
      points_per_dollar: rule.points_per_dollar,
      visit_threshold: rule.visit_threshold?.toString() || '',
      visit_reward: rule.visit_reward || '',
      point_expiry_days: rule.point_expiry_days?.toString() || '',
      is_active: rule.is_active,
    })
    setEditingId(rule.id)
    setShowForm(true)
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

      <main className="mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/loyalty">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">Loyalty Rules</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Configure how customers earn and redeem points
              </p>
            </div>
          </div>
          {!showForm && (
            <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Rule
            </Button>
          )}
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Rule' : 'New Loyalty Rule'}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Rule Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Standard Rewards"
                  />
                </div>
                <div>
                  <Label htmlFor="points_per_dollar">Points per Dollar *</Label>
                  <Input
                    id="points_per_dollar"
                    type="number"
                    step="0.1"
                    min="0"
                    value={formData.points_per_dollar}
                    onChange={(e) => setFormData({ ...formData, points_per_dollar: Number(e.target.value) })}
                    placeholder="1"
                  />
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Customers earn this many points for each dollar spent
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="visit_threshold">Visit Threshold (Optional)</Label>
                    <Input
                      id="visit_threshold"
                      type="number"
                      value={formData.visit_threshold}
                      onChange={(e) => setFormData({ ...formData, visit_threshold: e.target.value })}
                      placeholder="5"
                    />
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Reward after X visits
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="visit_reward">Visit Reward (Optional)</Label>
                    <Input
                      id="visit_reward"
                      value={formData.visit_reward}
                      onChange={(e) => setFormData({ ...formData, visit_reward: e.target.value })}
                      placeholder="Free coffee"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="point_expiry_days">Point Expiry Days (Optional)</Label>
                  <Input
                    id="point_expiry_days"
                    type="number"
                    value={formData.point_expiry_days}
                    onChange={(e) => setFormData({ ...formData, point_expiry_days: e.target.value })}
                    placeholder="180"
                  />
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Points expire after this many days (leave empty for no expiry)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="is_active">Active (only one active rule per organization)</Label>
                </div>
                {error && (
                  <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600 dark:text-red-400">
                    {error}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button
                    onClick={editingId ? () => updateRule(editingId) : createRule}
                    disabled={submitting}
                  >
                    {submitting ? 'Saving...' : editingId ? 'Update' : 'Create'}
                  </Button>
                  <Button variant="outline" onClick={resetForm} disabled={submitting}>
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
            <p className="text-gray-600 dark:text-gray-400">Loading rules...</p>
          </div>
        ) : rules.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-24">
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
                No loyalty rules configured yet
              </p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Rule
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {rules.map((rule) => (
              <Card key={rule.id} className={rule.is_active ? 'border-orange-500' : ''}>
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold">{rule.name}</h3>
                      {rule.is_active && (
                        <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600 dark:text-gray-400">Points per Dollar:</span>{' '}
                        <span className="font-medium">{rule.points_per_dollar}</span>
                      </div>
                      {rule.visit_threshold && (
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Visit Reward:</span>{' '}
                          <span className="font-medium">
                            After {rule.visit_threshold} visits: {rule.visit_reward}
                          </span>
                        </div>
                      )}
                      {rule.point_expiry_days && (
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Expiry:</span>{' '}
                          <span className="font-medium">{rule.point_expiry_days} days</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => startEdit(rule)} disabled={submitting}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

