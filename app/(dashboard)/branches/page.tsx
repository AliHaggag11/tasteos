'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MapPin, Plus, Edit, Trash2, X, BarChart3, Building2, TrendingUp, Phone, Mail } from 'lucide-react'
import { motion } from 'framer-motion'

interface Branch {
  id: string
  name: string
  address?: string
  phone?: string
  email?: string
  is_active: boolean
  created_at: string
}

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
    is_active: true,
  })
  const [showInactive, setShowInactive] = useState(false)

  useEffect(() => {
    fetchBranches()
  }, [])

  async function fetchBranches() {
    try {
      const url = showInactive 
        ? '/api/branches?include_inactive=true'
        : '/api/branches'
      const res = await fetch(url)
      const data = await res.json()
      
      if (!res.ok) {
        setError(data.error || 'Failed to load branches')
        return
      }
      
      setBranches(data.branches || [])
      setError('')
    } catch (error) {
      console.error('Error fetching branches:', error)
      setError('Failed to load branches. Please refresh the page.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBranches()
  }, [showInactive])

  async function createBranch() {
    if (!formData.name.trim()) {
      setError('Branch name is required')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          address: formData.address.trim() || undefined,
          phone: formData.phone.trim() || undefined,
          email: formData.email.trim() || undefined,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        fetchBranches()
        resetForm()
      } else {
        setError(data.error || 'Failed to create branch')
      }
    } catch (error) {
      console.error('Error creating branch:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function updateBranch(id: string) {
    if (!formData.name.trim()) {
      setError('Branch name is required')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/branches', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          name: formData.name.trim(),
          address: formData.address.trim() || undefined,
          phone: formData.phone.trim() || undefined,
          email: formData.email.trim() || undefined,
          is_active: formData.is_active,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        fetchBranches()
        resetForm()
      } else {
        setError(data.error || 'Failed to update branch')
      }
    } catch (error) {
      console.error('Error updating branch:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteBranch(id: string) {
    if (!confirm('Are you sure you want to delete this branch?')) return

    try {
      const res = await fetch('/api/branches', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })

      if (res.ok) {
        fetchBranches()
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to delete branch')
      }
    } catch (error) {
      console.error('Error deleting branch:', error)
      alert('Something went wrong. Please try again.')
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      address: '',
      phone: '',
      email: '',
    })
    setError('')
    setShowForm(false)
    setEditingId(null)
  }

  async function toggleBranchActive(id: string, currentStatus: boolean) {
    try {
      const res = await fetch('/api/branches', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          is_active: !currentStatus,
        }),
      })

      if (res.ok) {
        fetchBranches()
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to update branch status')
      }
    } catch (error) {
      console.error('Error toggling branch status:', error)
      alert('Something went wrong. Please try again.')
    }
  }

  function startEdit(branch: Branch) {
    setFormData({
      name: branch.name,
      address: branch.address || '',
      phone: branch.phone || '',
      email: branch.email || '',
      is_active: branch.is_active,
    })
    setEditingId(branch.id)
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
          <div>
            <h1 className="text-3xl font-bold">Branch Management</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Manage multiple locations from one dashboard
            </p>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">Show inactive</span>
            </label>
            <Link href="/branches/analytics">
              <Button variant="outline" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Analytics
              </Button>
            </Link>
            {!showForm && (
              <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Branch
              </Button>
            )}
          </div>
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{editingId ? 'Edit Branch' : 'New Branch'}</CardTitle>
              <Button variant="outline" size="sm" onClick={resetForm}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Branch Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Downtown Branch"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="123 Main St, City"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+20 10 1234 5678"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="branch@example.com"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="is_active" className="cursor-pointer">Active</Label>
                </div>
                {error && (
                  <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600 dark:text-red-400">
                    {error}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button 
                    onClick={editingId ? () => updateBranch(editingId) : createBranch}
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
            <p className="text-gray-600 dark:text-gray-400">Loading branches...</p>
          </div>
        ) : branches.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-orange-600" />
                Your Branches
              </CardTitle>
              <CardDescription>
                All locations under your organization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <MapPin className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400 mb-4">No branches yet</p>
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Branch
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-orange-600" />
                Your Branches
              </CardTitle>
              <CardDescription>
                All locations under your organization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {branches.map((branch) => (
                  <motion.div
                    key={branch.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-center justify-between p-4 border rounded-lg transition-colors ${
                      branch.is_active
                        ? 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'
                        : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 opacity-75'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold">{branch.name}</h3>
                        <span className={`px-2 py-0.5 text-xs rounded-full ${
                          branch.is_active
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                        }`}>
                          {branch.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      {branch.address && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {branch.address}
                        </p>
                      )}
                      <div className="flex gap-4 mt-2 text-sm text-gray-600 dark:text-gray-400">
                        {branch.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {branch.phone}
                          </span>
                        )}
                        {branch.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {branch.email}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/branches/${branch.id}/analytics`}>
                        <Button variant="outline" size="sm" className="flex items-center gap-1">
                          <BarChart3 className="h-3 w-3" />
                          Metrics
                        </Button>
                      </Link>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => toggleBranchActive(branch.id, branch.is_active)}
                        title={branch.is_active ? 'Deactivate branch' : 'Activate branch'}
                      >
                        <Building2 className={`h-4 w-4 ${branch.is_active ? '' : 'text-green-600'}`} />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => startEdit(branch)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => deleteBranch(branch.id)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
