'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  MessageSquare, 
  TrendingUp, 
  Users, 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  Sparkles,
  Calendar,
  Target,
  Send,
  BarChart3
} from 'lucide-react'
import { motion } from 'framer-motion'

interface Campaign {
  id: string
  name: string
  description?: string
  target_segment: string
  discount_code?: string
  discount_percentage?: number
  valid_from: string
  valid_until: string
  is_active: boolean
  created_at: string
  metrics?: {
    total_targets: number
    sent: number
    delivered: number
    opened: number
    clicked: number
    converted: number
    open_rate: string
    click_rate: string
    conversion_rate: string
  }
}

export default function MarketingPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [generatingCopy, setGeneratingCopy] = useState(false)
  const [stats, setStats] = useState({ totalRecipients: 0, activeCampaigns: 0, conversionRate: 0 })
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    target_segment: 'all' as 'inactive' | 'high_spenders' | 'birthday' | 'all',
    discount_code: '',
    discount_percentage: '',
    valid_from: '',
    valid_until: '',
    message_template: '',
  })
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    fetchCampaigns()
    fetchStats()
  }, [])

  async function fetchCampaigns() {
    try {
      const res = await fetch('/api/campaigns?include_inactive=true')
      const data = await res.json()
      
      if (res.ok) {
        setCampaigns(data.campaigns || [])
      }
    } catch (error) {
      console.error('Error fetching campaigns:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchStats() {
    try {
      const res = await fetch('/api/campaigns')
      const data = await res.json()
      
      if (res.ok) {
        const campaigns = data.campaigns || []
        const totalRecipients = campaigns.reduce((sum: number, c: Campaign) => sum + (c.metrics?.sent || 0), 0)
        const activeCampaigns = campaigns.filter((c: Campaign) => c.is_active).length
        const totalSent = campaigns.reduce((sum: number, c: Campaign) => sum + (c.metrics?.sent || 0), 0)
        const totalConverted = campaigns.reduce((sum: number, c: Campaign) => sum + (c.metrics?.converted || 0), 0)
        const conversionRate = totalSent > 0 ? (totalConverted / totalSent * 100) : 0
        
        setStats({
          totalRecipients,
          activeCampaigns,
          conversionRate,
        })
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  async function generateAICopy() {
    setGeneratingCopy(true)
    try {
      const res = await fetch('/api/ai/campaign-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignType: formData.name || 'Special Offer',
          discountCode: formData.discount_code || undefined,
          discountPercentage: formData.discount_percentage ? parseFloat(formData.discount_percentage) : undefined,
          targetSegment: formData.target_segment,
          tone: 'friendly',
        }),
      })
      
      const data = await res.json()
      
      if (res.ok && data.copy) {
        setFormData({ ...formData, message_template: data.copy.message })
      }
    } catch (error) {
      console.error('Error generating copy:', error)
    } finally {
      setGeneratingCopy(false)
    }
  }

  async function createCampaign() {
    if (!formData.name.trim() || !formData.valid_from || !formData.valid_until) {
      alert('Please fill in all required fields')
      return
    }

    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          discount_percentage: formData.discount_percentage ? parseFloat(formData.discount_percentage) : undefined,
          valid_from: formData.valid_from ? new Date(formData.valid_from).toISOString() : '',
          valid_until: formData.valid_until ? new Date(formData.valid_until).toISOString() : '',
        }),
      })

      const data = await res.json()

      if (res.ok) {
        fetchCampaigns()
        fetchStats()
        resetForm()
      } else {
        alert(data.error || 'Failed to create campaign')
      }
    } catch (error) {
      console.error('Error creating campaign:', error)
      alert('Something went wrong. Please try again.')
    }
  }

  async function updateCampaign() {
    if (!editingId) return

    try {
      const res = await fetch('/api/campaigns', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId,
          ...formData,
          discount_percentage: formData.discount_percentage ? parseFloat(formData.discount_percentage) : undefined,
          valid_from: formData.valid_from ? new Date(formData.valid_from).toISOString() : '',
          valid_until: formData.valid_until ? new Date(formData.valid_until).toISOString() : '',
        }),
      })

      if (res.ok) {
        fetchCampaigns()
        fetchStats()
        resetForm()
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to update campaign')
      }
    } catch (error) {
      console.error('Error updating campaign:', error)
      alert('Something went wrong. Please try again.')
    }
  }

  async function sendCampaign(id: string) {
    if (!confirm('Are you sure you want to send this campaign to all target customers?')) return

    try {
      const res = await fetch(`/api/campaigns/${id}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel: 'whatsapp' }), // Default to WhatsApp, can be made selectable
      })

      const data = await res.json()

      if (res.ok) {
        alert(`Campaign sent successfully! ${data.sent} messages sent out of ${data.total} targets.`)
        fetchCampaigns()
        fetchStats()
      } else {
        alert(data.error || 'Failed to send campaign')
      }
    } catch (error) {
      console.error('Error sending campaign:', error)
      alert('Something went wrong. Please try again.')
    }
  }

  async function deleteCampaign(id: string) {
    if (!confirm('Are you sure you want to delete this campaign?')) return

    try {
      const res = await fetch('/api/campaigns', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })

      if (res.ok) {
        fetchCampaigns()
        fetchStats()
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to delete campaign')
      }
    } catch (error) {
      console.error('Error deleting campaign:', error)
      alert('Something went wrong. Please try again.')
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      description: '',
      target_segment: 'all',
      discount_code: '',
      discount_percentage: '',
      valid_from: '',
      valid_until: '',
      message_template: '',
    })
    setEditingId(null)
    setShowForm(false)
  }

  function startEdit(campaign: Campaign) {
    setFormData({
      name: campaign.name,
      description: campaign.description || '',
      target_segment: campaign.target_segment as any,
      discount_code: campaign.discount_code || '',
      discount_percentage: campaign.discount_percentage?.toString() || '',
      valid_from: campaign.valid_from ? new Date(campaign.valid_from).toISOString().slice(0, 16) : '',
      valid_until: campaign.valid_until ? new Date(campaign.valid_until).toISOString().slice(0, 16) : '',
      message_template: '',
    })
    setEditingId(campaign.id)
    setShowForm(true)
  }

  const segmentLabels: Record<string, string> = {
    inactive: 'Inactive Customers',
    high_spenders: 'High Spenders',
    birthday: 'Birthday',
    all: 'All Customers',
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
            <h1 className="text-3xl font-bold">Marketing Automation</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Send targeted campaigns to your customers
            </p>
          </div>
          {!showForm && (
            <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Campaign
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Recipients</CardTitle>
                <Users className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalRecipients}</div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">This month</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Campaigns</CardTitle>
                <MessageSquare className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.activeCampaigns}</div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Currently running</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.conversionRate.toFixed(1)}%</div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Average conversion</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Campaign Form */}
        {showForm && (
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{editingId ? 'Edit Campaign' : 'New Campaign'}</CardTitle>
              <Button variant="outline" size="sm" onClick={resetForm}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Campaign Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Summer Sale 2024"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Campaign description"
                  />
                </div>

                <div>
                  <Label htmlFor="target_segment">Target Segment *</Label>
                  <select
                    id="target_segment"
                    value={formData.target_segment}
                    onChange={(e) => setFormData({ ...formData, target_segment: e.target.value as any })}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
                  >
                    <option value="all">All Customers</option>
                    <option value="inactive">Inactive Customers (no orders in 30 days)</option>
                    <option value="high_spenders">High Spenders (top 20%)</option>
                    <option value="birthday">Birthday (coming soon)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="discount_code">Discount Code</Label>
                    <Input
                      id="discount_code"
                      value={formData.discount_code}
                      onChange={(e) => setFormData({ ...formData, discount_code: e.target.value })}
                      placeholder="SUMMER2024"
                    />
                  </div>
                  <div>
                    <Label htmlFor="discount_percentage">Discount %</Label>
                    <Input
                      id="discount_percentage"
                      type="number"
                      min="0"
                      max="100"
                      value={formData.discount_percentage}
                      onChange={(e) => setFormData({ ...formData, discount_percentage: e.target.value })}
                      placeholder="10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="valid_from">Valid From *</Label>
                    <Input
                      id="valid_from"
                      type="datetime-local"
                      value={formData.valid_from}
                      onChange={(e) => setFormData({ ...formData, valid_from: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="valid_until">Valid Until *</Label>
                    <Input
                      id="valid_until"
                      type="datetime-local"
                      value={formData.valid_until}
                      onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label htmlFor="message_template">Message Template</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateAICopy}
                      disabled={generatingCopy}
                      className="flex items-center gap-1"
                    >
                      <Sparkles className="h-3 w-3" />
                      {generatingCopy ? 'Generating...' : 'AI Generate'}
                    </Button>
                  </div>
                  <textarea
                    id="message_template"
                    value={formData.message_template}
                    onChange={(e) => setFormData({ ...formData, message_template: e.target.value })}
                    placeholder="Campaign message (will be auto-generated for SMS/WhatsApp)"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-900"
                    rows={4}
                  />
                </div>

                <div className="flex gap-2">
                  <Button onClick={editingId ? updateCampaign : createCampaign}>
                    {editingId ? 'Update' : 'Create'} Campaign
                  </Button>
                  <Button variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Campaigns List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
            <p className="text-gray-600 dark:text-gray-400">Loading campaigns...</p>
          </div>
        ) : campaigns.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400 mb-4">No campaigns yet</p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create First Campaign
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Campaigns</CardTitle>
              <CardDescription>All your marketing campaigns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {campaigns.map((campaign) => (
                  <motion.div
                    key={campaign.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-gray-200 dark:border-gray-800 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold">{campaign.name}</h3>
                          <span className={`px-2 py-0.5 text-xs rounded-full ${
                            campaign.is_active
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                          }`}>
                            {campaign.is_active ? 'Active' : 'Inactive'}
                          </span>
                          <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
                            <Target className="h-3 w-3 inline mr-1" />
                            {segmentLabels[campaign.target_segment] || campaign.target_segment}
                          </span>
                        </div>
                        {campaign.description && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{campaign.description}</p>
                        )}
                        <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                          {campaign.discount_code && (
                            <span>Code: <strong>{campaign.discount_code}</strong></span>
                          )}
                          {campaign.discount_percentage && (
                            <span><strong>{campaign.discount_percentage}%</strong> off</span>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(campaign.valid_from).toLocaleDateString()} - {new Date(campaign.valid_until).toLocaleDateString()}
                          </span>
                        </div>
                        {campaign.metrics && (
                          <div className="mt-3 space-y-2">
                            <div className="grid grid-cols-4 gap-4 text-sm">
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">Sent:</span>
                                <strong className="ml-2">{campaign.metrics.sent}</strong>
                              </div>
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">Opened:</span>
                                <strong className="ml-2">{campaign.metrics.opened} ({campaign.metrics.open_rate}%)</strong>
                              </div>
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">Clicked:</span>
                                <strong className="ml-2">{campaign.metrics.clicked} ({campaign.metrics.click_rate}%)</strong>
                              </div>
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">Converted:</span>
                                <strong className="ml-2 text-green-600">{campaign.metrics.converted} ({campaign.metrics.conversion_rate}%)</strong>
                              </div>
                            </div>
                            {(campaign.metrics.revenue !== undefined || campaign.metrics.roi !== undefined) && (
                              <div className="grid grid-cols-4 gap-4 text-sm pt-2 border-t border-gray-200 dark:border-gray-800">
                                <div>
                                  <span className="text-gray-600 dark:text-gray-400">Revenue:</span>
                                  <strong className="ml-2 text-green-600">{campaign.metrics.revenue?.toFixed(2) || '0.00'} EGP</strong>
                                </div>
                                <div>
                                  <span className="text-gray-600 dark:text-gray-400">Cost:</span>
                                  <strong className="ml-2">{campaign.metrics.cost?.toFixed(2) || '0.00'} EGP</strong>
                                </div>
                                <div>
                                  <span className="text-gray-600 dark:text-gray-400">ROI:</span>
                                  <strong className={`ml-2 ${(campaign.metrics.roi || 0) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {campaign.metrics.roi?.toFixed(1) || '0'}%
                                  </strong>
                                </div>
                                <div>
                                  <span className="text-gray-600 dark:text-gray-400">Net Profit:</span>
                                  <strong className={`ml-2 ${(campaign.metrics.net_profit || 0) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {campaign.metrics.net_profit?.toFixed(2) || '0.00'} EGP
                                  </strong>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {campaign.is_active && campaign.metrics && campaign.metrics.sent === 0 && (
                          <Button 
                            variant="default" 
                            size="sm" 
                            onClick={() => sendCampaign(campaign.id)}
                            className="flex items-center gap-1"
                          >
                            <Send className="h-3 w-3" />
                            Send
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => startEdit(campaign)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => deleteCampaign(campaign.id)}>
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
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
