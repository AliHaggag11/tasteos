'use client'

import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertTriangle, Package, TrendingDown, X, Plus, Edit, Trash2, ShoppingCart, Calendar, Upload, Download, FileSpreadsheet, HelpCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'

interface Ingredient {
  id: string
  name: string
  unit: string
  category: string | null
  supplier: string | null
  avg_cost_per_unit?: number | null
}

interface Branch {
  id: string
  name: string
}

interface MenuItem {
  id: string
  name_en: string
  name_ar?: string
  price: number
  categories?: {
    id: string
    name_en: string
    name_ar?: string
  }
}

interface StockLevel {
  id: string
  branch_id: string
  ingredient_id: string | null
  menu_item_id: string | null
  current_quantity: number
  par_level: number
  reorder_point: number
  last_updated: string
  branches: Branch
  ingredients: Ingredient | null
  menu_items: MenuItem | null
}

interface Alert {
  id: string
  branch_id: string
  ingredient_id: string
  alert_type: string
  message: string
  is_resolved: boolean
  created_at: string
  branches: Branch
  ingredients: Ingredient
}

interface RunoutPrediction {
  stock_level_id: string
  branch_id: string
  ingredient: Ingredient
  current_quantity: number
  reorder_point: number
  daily_consumption: number
  days_until_empty: number
  days_until_reorder: number
  estimated_runout_date: string
  estimated_reorder_date: string
  status: 'critical' | 'warning' | 'good'
}

interface PurchaseOrder {
  id: string
  branch_id: string
  po_number: string
  status: string
  total_amount: number
  supplier: string | null
  notes: string | null
  expected_delivery_date: string | null
  created_at: string
  branches: Branch
  purchase_order_items: Array<{
    id: string
    quantity: number
    unit_price: number
    total_price: number
    ingredients: Ingredient
  }>
}

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState<'ingredients' | 'stock' | 'alerts' | 'predictions' | 'purchase-orders'>('ingredients')
  const [stats, setStats] = useState({ totalIngredients: 0, lowStockItems: 0, totalStockValue: 0 })
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [stockLevels, setStockLevels] = useState<StockLevel[]>([])
  const [stockType, setStockType] = useState<'ingredient' | 'product'>('ingredient')
  const [stockViewFilter, setStockViewFilter] = useState<'all' | 'ingredients' | 'products'>('all')
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [predictions, setPredictions] = useState<RunoutPrediction[]>([])
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showPOForm, setShowPOForm] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showBulkUpload, setShowBulkUpload] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<string>('')
  const [uploadResult, setUploadResult] = useState<{ success: boolean; message: string; imported?: number; errors?: any } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [formData, setFormData] = useState({
    name: '',
    unit: '',
    category: '',
    supplier: '',
  })
  const [stockFormData, setStockFormData] = useState({
    branch_id: '',
    ingredient_id: '',
    menu_item_id: '',
    current_quantity: '',
    par_level: '',
    reorder_point: '',
  })

  useEffect(() => {
    fetchInitialData()
    
    // Set up realtime subscriptions for inventory
    const supabase = createClient()
    
    // Realtime for stock levels
    const stockChannel = supabase
      .channel('inventory-stock-levels')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'stock_levels',
        },
        (payload) => {
          // Refresh stock levels when changed
          fetchStockLevels()
          // Also refresh stats
          fetchInitialData()
        }
      )
      .subscribe()
    
    // Realtime for stock alerts (new alerts)
    const alertsChannel = supabase
      .channel('inventory-stock-alerts')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'stock_alerts',
        },
        (payload) => {
          // Refresh alerts when new alert is created
          fetchAlerts()
          // Also refresh stats
          fetchInitialData()
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'stock_alerts',
        },
        (payload) => {
          // Refresh alerts when alert is resolved/updated
          fetchAlerts()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(stockChannel)
      supabase.removeChannel(alertsChannel)
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'stock' && stockLevels.length === 0) {
      fetchStockLevels()
    } else if (activeTab === 'alerts' && alerts.length === 0) {
      fetchAlerts()
    } else if (activeTab === 'predictions' && predictions.length === 0) {
      fetchPredictions()
    } else if (activeTab === 'purchase-orders' && purchaseOrders.length === 0) {
      fetchPurchaseOrders()
    }
  }, [activeTab])

  async function fetchInitialData() {
    setLoading(true)
    try {
      const [statsRes, ingredientsRes, menuItemsRes, branchesRes] = await Promise.all([
        fetch('/api/inventory/stats'),
        fetch('/api/inventory/ingredients'),
        fetch('/api/menu/items'),
        fetch('/api/branches'),
      ])
      
      const statsData = await statsRes.json()
      const ingredientsData = await ingredientsRes.json()
      const menuItemsData = await menuItemsRes.json()
      const branchesData = await branchesRes.json()
      
      setStats(statsData.stats || { totalIngredients: 0, lowStockItems: 0, totalStockValue: 0 })
      setIngredients(ingredientsData.ingredients || [])
      setMenuItems(menuItemsData.items || [])
      setBranches(branchesData.branches || [])
      if (branchesData.branches?.length > 0 && !stockFormData.branch_id) {
        setStockFormData(prev => ({ ...prev, branch_id: branchesData.branches[0].id }))
      }
    } catch (error) {
      console.error('Error fetching initial data:', error)
      setStats({ totalIngredients: 0, lowStockItems: 0, totalStockValue: 0 })
      setIngredients([])
      setMenuItems([])
      setBranches([])
    } finally {
      setLoading(false)
    }
  }

  async function fetchStockLevels() {
    try {
      const res = await fetch('/api/inventory/stock')
      const data = await res.json()
      setStockLevels(data.stockLevels || [])
    } catch (error) {
      console.error('Error fetching stock levels:', error)
    }
  }

  async function fetchAlerts() {
    try {
      const res = await fetch('/api/inventory/alerts?is_resolved=false')
      const data = await res.json()
      setAlerts(data.alerts || [])
    } catch (error) {
      console.error('Error fetching alerts:', error)
    }
  }

  async function fetchPredictions() {
    try {
      const res = await fetch('/api/inventory/runout-predictions')
      const data = await res.json()
      setPredictions(data.predictions || [])
    } catch (error) {
      console.error('Error fetching predictions:', error)
    }
  }

  async function fetchPurchaseOrders() {
    try {
      const res = await fetch('/api/inventory/purchase-orders')
      const data = await res.json()
      setPurchaseOrders(data.purchaseOrders || [])
    } catch (error) {
      console.error('Error fetching purchase orders:', error)
    }
  }

  async function createIngredient() {
    if (!formData.name.trim() || !formData.unit.trim()) {
      setError('Name and unit are required')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/inventory/ingredients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          unit: formData.unit.trim(),
          category: formData.category.trim() || null,
          supplier: formData.supplier.trim() || null,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        await fetchInitialData()
        resetForm()
      } else {
        setError(data.error || 'Failed to create ingredient')
      }
    } catch (error) {
      console.error('Error creating ingredient:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function updateIngredient(id: string) {
    try {
      const res = await fetch(`/api/inventory/ingredients`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...formData }),
      })
      
      if (res.ok) {
        await fetchInitialData()
        setEditingId(null)
        resetForm()
      }
    } catch (error) {
      console.error('Error updating ingredient:', error)
    }
  }

  async function deleteIngredient(id: string) {
    if (!confirm('Are you sure you want to delete this ingredient?')) return
    
    try {
      const res = await fetch(`/api/inventory/ingredients`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      
      if (res.ok) {
        await fetchInitialData()
      }
    } catch (error) {
      console.error('Error deleting ingredient:', error)
    }
  }

  async function createStockLevel() {
    if (!stockFormData.branch_id) {
      setError('Branch is required')
      return
    }

    if (stockType === 'ingredient' && !stockFormData.ingredient_id) {
      setError('Ingredient is required')
      return
    }

    if (stockType === 'product' && !stockFormData.menu_item_id) {
      setError('Product is required')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const body: any = {
        branch_id: stockFormData.branch_id,
        current_quantity: parseFloat(stockFormData.current_quantity) || 0,
        par_level: parseFloat(stockFormData.par_level) || 0,
        reorder_point: parseFloat(stockFormData.reorder_point) || 0,
      }

      if (stockType === 'ingredient') {
        body.ingredient_id = stockFormData.ingredient_id
      } else {
        body.menu_item_id = stockFormData.menu_item_id
      }

      const res = await fetch('/api/inventory/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (res.ok) {
        await fetchStockLevels()
        resetStockForm()
      } else {
        setError(data.error || 'Failed to create stock level')
      }
    } catch (error) {
      console.error('Error creating stock level:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setFormData({ name: '', unit: '', category: '', supplier: '' })
    setShowForm(false)
    setEditingId(null)
    setError('')
  }

  function resetStockForm() {
    setStockFormData({ branch_id: '', ingredient_id: '', menu_item_id: '', current_quantity: '', par_level: '', reorder_point: '' })
    setError('')
    setStockType('ingredient')
  }

  const filteredStockLevels = stockLevels.filter((stock) => {
    if (stockViewFilter === 'ingredients') return stock.ingredient_id !== null
    if (stockViewFilter === 'products') return stock.menu_item_id !== null
    return true
  })

  function startEdit(ingredient: Ingredient) {
    setFormData({
      name: ingredient.name,
      unit: ingredient.unit,
      category: ingredient.category || '',
      supplier: ingredient.supplier || '',
    })
    setEditingId(ingredient.id)
    setShowForm(true)
  }

  function downloadTemplate() {
    const link = document.createElement('a')
    link.href = '/ingredients-template.csv'
    link.download = 'ingredients-template.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  async function handleBulkUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    const validExtensions = ['.csv', '.xlsx', '.xls']
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase()
    
    if (!validExtensions.includes(fileExtension)) {
      setError('Please select a CSV or XLSX file')
      return
    }

    setUploading(true)
    setUploadProgress('Uploading file...')
    setError('')
    setUploadResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const res = await fetch('/api/inventory/ingredients/bulk-upload', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (res.ok) {
        setUploadResult({
          success: true,
          message: data.message || `Successfully imported ${data.imported} ingredient(s)`,
          imported: data.imported,
          errors: data.errors,
        })
        await fetchInitialData()
        setTimeout(() => {
          setShowBulkUpload(false)
          setUploadResult(null)
        }, 3000)
      } else {
        setUploadResult({
          success: false,
          message: data.error || 'Failed to upload ingredients',
          errors: data.details,
        })
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      setUploadResult({
        success: false,
        message: 'Something went wrong. Please try again.',
      })
    } finally {
      setUploading(false)
      setUploadProgress('')
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Inventory Management</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Track ingredients and manage stock levels
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-orange-600" />
                Total Ingredients
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats?.totalIngredients ?? 0}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Items tracked</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                Low Stock Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats?.lowStockItems ?? 0}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Need reorder</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-orange-600" />
                Stock Value
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats?.totalStockValue ?? 0} EGP</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Total inventory value</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200 dark:border-gray-800">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('ingredients')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'ingredients'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Ingredients
            </button>
            <button
              onClick={() => setActiveTab('stock')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'stock'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Stock Levels
            </button>
            <button
              onClick={() => setActiveTab('alerts')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'alerts'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Alerts ({alerts.length})
            </button>
            <button
              onClick={() => setActiveTab('predictions')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'predictions'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Calendar className="h-4 w-4 inline mr-1" />
              Runout Timeline
            </button>
            <button
              onClick={() => setActiveTab('purchase-orders')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'purchase-orders'
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <ShoppingCart className="h-4 w-4 inline mr-1" />
              Purchase Orders
            </button>
          </nav>
        </div>

        {/* Ingredients Tab */}
        {activeTab === 'ingredients' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Ingredients</CardTitle>
                  <CardDescription>Manage your ingredients database</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setShowBulkUpload(!showBulkUpload)}>
                    <Upload className="h-4 w-4 mr-2" />
                    Bulk Upload
                  </Button>
                  <Button onClick={() => setShowForm(!showForm)}>
                    {showForm ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                    {showForm ? 'Cancel' : 'Add Ingredient'}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <AnimatePresence>
                {showBulkUpload && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mb-6 p-6 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold mb-1">Bulk Upload Ingredients</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Upload multiple ingredients at once using CSV or XLSX format</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setShowBulkUpload(false)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Guide Section */}
                    <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="flex items-start gap-3">
                        <HelpCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">How to Bulk Upload</h4>
                          <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800 dark:text-blue-300">
                            <li>Download the sample template CSV file below to see the required format</li>
                            <li>Fill in your ingredient data following the template structure</li>
                            <li><strong>Required columns:</strong> name, unit</li>
                            <li><strong>Optional columns:</strong> category, supplier</li>
                            <li>Ensure column headers match exactly: name, unit, category, supplier</li>
                            <li>Save your file as CSV (.csv) or Excel (.xlsx) format</li>
                            <li>Click "Choose File" and select your prepared file</li>
                            <li>Review any validation errors and fix them if needed</li>
                          </ol>
                        </div>
                      </div>
                    </div>

                    {/* File Upload Section */}
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="file-upload" className="mb-2 block">Select File (CSV or XLSX)</Label>
                        <div className="flex items-center gap-3">
                          <input
                            ref={fileInputRef}
                            id="file-upload"
                            type="file"
                            accept=".csv,.xlsx,.xls"
                            onChange={handleBulkUpload}
                            className="hidden"
                            disabled={uploading}
                          />
                          <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className="flex items-center gap-2"
                          >
                            <FileSpreadsheet className="h-4 w-4" />
                            Choose File
                          </Button>
                          <Button
                            variant="outline"
                            onClick={downloadTemplate}
                            className="flex items-center gap-2"
                          >
                            <Download className="h-4 w-4" />
                            Download Template
                          </Button>
                        </div>
                      </div>

                      {uploadProgress && (
                        <div className="text-sm text-gray-600 dark:text-gray-400">{uploadProgress}</div>
                      )}

                      <AnimatePresence>
                        {uploadResult && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className={`p-4 rounded-lg ${
                              uploadResult.success
                                ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                                : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                            }`}
                          >
                            <div className={`font-medium ${
                              uploadResult.success
                                ? 'text-green-900 dark:text-green-200'
                                : 'text-red-900 dark:text-red-200'
                            }`}>
                              {uploadResult.message}
                            </div>
                            {uploadResult.errors && uploadResult.errors.length > 0 && (
                              <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                                <p className="font-medium mb-1">Validation errors:</p>
                                <ul className="list-disc list-inside space-y-1">
                                  {uploadResult.errors.slice(0, 5).map((err: any, idx: number) => (
                                    <li key={idx}>
                                      Row {err.row}: {err.errors.join(', ')}
                                    </li>
                                  ))}
                                  {uploadResult.errors.length > 5 && (
                                    <li className="italic">... and {uploadResult.errors.length - 5} more</li>
                                  )}
                                </ul>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {showForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg"
                  >
                    <h3 className="text-lg font-semibold mb-4">{editingId ? 'Edit' : 'Add'} Ingredient</h3>
                    {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded">{error}</div>}
                    
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label htmlFor="name">Name *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="unit">Unit *</Label>
                        <Input
                          id="unit"
                          value={formData.unit}
                          onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                          placeholder="e.g., kg, grams, liters"
                        />
                      </div>
                      <div>
                        <Label htmlFor="category">Category</Label>
                        <Input
                          id="category"
                          value={formData.category}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="supplier">Supplier</Label>
                        <Input
                          id="supplier"
                          value={formData.supplier}
                          onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                        />
                      </div>
                    </div>
                    
                    <div className="mt-4 flex gap-2">
                      <Button
                        onClick={editingId ? () => updateIngredient(editingId) : createIngredient}
                        disabled={submitting}
                      >
                        {editingId ? 'Update' : 'Create'}
                      </Button>
                      <Button variant="outline" onClick={resetForm} disabled={submitting}>
                        Cancel
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {loading ? (
                <div className="text-center py-12">Loading...</div>
              ) : ingredients.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No ingredients added yet</p>
                  <Button className="mt-4" onClick={() => setShowForm(true)}>
                    Add Your First Ingredient
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800">
                        <th className="text-left py-3 px-4 font-semibold">Name</th>
                        <th className="text-left py-3 px-4 font-semibold">Unit</th>
                        <th className="text-left py-3 px-4 font-semibold">Category</th>
                        <th className="text-left py-3 px-4 font-semibold">Supplier</th>
                        <th className="text-right py-3 px-4 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ingredients.map((ingredient) => (
                        <tr key={ingredient.id} className="border-b border-gray-200 dark:border-gray-800">
                          <td className="py-3 px-4">{ingredient.name}</td>
                          <td className="py-3 px-4">{ingredient.unit}</td>
                          <td className="py-3 px-4">{ingredient.category || '-'}</td>
                          <td className="py-3 px-4">{ingredient.supplier || '-'}</td>
                          <td className="py-3 px-4 text-right">
                            <Button variant="ghost" size="sm" onClick={() => startEdit(ingredient)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => deleteIngredient(ingredient.id)}>
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Stock Levels Tab */}
        {activeTab === 'stock' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Stock Levels</CardTitle>
                  <CardDescription>Monitor your ingredient and product inventory by branch</CardDescription>
                </div>
                <Button onClick={() => setShowForm(!showForm)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Stock
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Filter Tabs */}
              <div className="mb-6 flex gap-2 border-b border-gray-200 dark:border-gray-800">
                <button
                  onClick={() => setStockViewFilter('all')}
                  className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                    stockViewFilter === 'all'
                      ? 'border-orange-500 text-orange-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  All Stock
                </button>
                <button
                  onClick={() => setStockViewFilter('ingredients')}
                  className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                    stockViewFilter === 'ingredients'
                      ? 'border-orange-500 text-orange-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Ingredients
                </button>
                <button
                  onClick={() => setStockViewFilter('products')}
                  className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                    stockViewFilter === 'products'
                      ? 'border-orange-500 text-orange-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Products
                </button>
              </div>

              <AnimatePresence>
                {showForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg"
                  >
                    <h3 className="text-lg font-semibold mb-4">Add Stock Level</h3>
                    {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded">{error}</div>}
                    
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label htmlFor="stock-type">Type *</Label>
                        <select
                          id="stock-type"
                          value={stockType}
                          onChange={(e) => {
                            setStockType(e.target.value as 'ingredient' | 'product')
                            setStockFormData({ ...stockFormData, ingredient_id: '', menu_item_id: '' })
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        >
                          <option value="ingredient">Ingredient</option>
                          <option value="product">Product (Menu Item)</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="branch">Branch *</Label>
                        <select
                          id="branch"
                          value={stockFormData.branch_id}
                          onChange={(e) => setStockFormData({ ...stockFormData, branch_id: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        >
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.id} value={branch.id}>{branch.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <Label htmlFor={stockType === 'ingredient' ? 'ingredient' : 'product'}>
                          {stockType === 'ingredient' ? 'Ingredient' : 'Product'} *
                        </Label>
                        {stockType === 'ingredient' ? (
                          <select
                            id="ingredient"
                            value={stockFormData.ingredient_id}
                            onChange={(e) => setStockFormData({ ...stockFormData, ingredient_id: e.target.value, menu_item_id: '' })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                          >
                            <option value="">Select ingredient</option>
                            {ingredients.map((ingredient) => (
                              <option key={ingredient.id} value={ingredient.id}>{ingredient.name}</option>
                            ))}
                          </select>
                        ) : (
                          <select
                            id="product"
                            value={stockFormData.menu_item_id}
                            onChange={(e) => setStockFormData({ ...stockFormData, menu_item_id: e.target.value, ingredient_id: '' })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md"
                          >
                            <option value="">Select product</option>
                            {menuItems.map((item) => (
                              <option key={item.id} value={item.id}>{item.name_en}</option>
                            ))}
                          </select>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="current">Current Quantity</Label>
                        <Input
                          id="current"
                          type="number"
                          value={stockFormData.current_quantity}
                          onChange={(e) => setStockFormData({ ...stockFormData, current_quantity: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="par">Par Level</Label>
                        <Input
                          id="par"
                          type="number"
                          value={stockFormData.par_level}
                          onChange={(e) => setStockFormData({ ...stockFormData, par_level: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="reorder">Reorder Point</Label>
                        <Input
                          id="reorder"
                          type="number"
                          value={stockFormData.reorder_point}
                          onChange={(e) => setStockFormData({ ...stockFormData, reorder_point: e.target.value })}
                        />
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <Button onClick={createStockLevel} disabled={submitting}>
                        Create
                      </Button>
                      <Button variant="outline" onClick={resetStockForm} className="ml-2">
                        Cancel
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {filteredStockLevels.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No stock levels added yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800">
                        <th className="text-left py-3 px-4 font-semibold">Branch</th>
                        <th className="text-left py-3 px-4 font-semibold">Type</th>
                        <th className="text-left py-3 px-4 font-semibold">Item</th>
                        <th className="text-right py-3 px-4 font-semibold">Current</th>
                        <th className="text-right py-3 px-4 font-semibold">Par Level</th>
                        <th className="text-right py-3 px-4 font-semibold">Reorder Point</th>
                        <th className="text-left py-3 px-4 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStockLevels.map((stock) => {
                        const isIngredient = stock.ingredient_id !== null
                        const itemName = isIngredient 
                          ? stock.ingredients?.name || 'Unknown'
                          : stock.menu_items?.name_en || 'Unknown'
                        const unit = isIngredient ? stock.ingredients?.unit || '' : 'units'
                        
                        return (
                          <tr key={stock.id} className="border-b border-gray-200 dark:border-gray-800">
                            <td className="py-3 px-4">{stock.branches.name}</td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                isIngredient
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                  : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                              }`}>
                                {isIngredient ? 'Ingredient' : 'Product'}
                              </span>
                            </td>
                            <td className="py-3 px-4">{itemName}</td>
                            <td className="py-3 px-4 text-right">{stock.current_quantity} {unit}</td>
                            <td className="py-3 px-4 text-right">{stock.par_level} {unit}</td>
                            <td className="py-3 px-4 text-right">{stock.reorder_point} {unit}</td>
                            <td className="py-3 px-4">
                              {stock.current_quantity <= stock.reorder_point ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                                  Low Stock
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                  OK
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <Card>
            <CardHeader>
              <CardTitle>Low Stock Alerts</CardTitle>
              <CardDescription>Items running low on stock</CardDescription>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <div className="text-center py-12">
                  <AlertTriangle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No low stock alerts</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {alerts.map((alert) => (
                    <div key={alert.id} className="p-4 border border-orange-200 dark:border-orange-800 rounded-lg bg-orange-50 dark:bg-orange-900/20">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-orange-900 dark:text-orange-200">
                            {alert.ingredients.name} - {alert.branches.name}
                          </h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{alert.message}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                            {new Date(alert.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Runout Predictions Tab */}
        {activeTab === 'predictions' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-orange-600" />
                    Predicted Runout Timeline
                  </CardTitle>
                  <CardDescription>Visual timeline showing when ingredients will run out</CardDescription>
                </div>
                <Button onClick={fetchPredictions} variant="outline" size="sm">
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {predictions.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No predictions available</p>
                  <p className="text-sm text-gray-500 mt-2">Add stock levels and recipes to see runout predictions</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {predictions.map((prediction) => (
                    <div key={prediction.stock_level_id} className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h4 className="font-semibold text-lg">{prediction.ingredient.name}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {prediction.current_quantity} {prediction.ingredient.unit} remaining
                          </p>
                        </div>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                          prediction.status === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                          prediction.status === 'warning' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200' :
                          'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        }`}>
                          {prediction.status === 'critical' ? 'Critical' : prediction.status === 'warning' ? 'Warning' : 'Good'}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 mb-4">
                        <div>
                          <p className="text-xs text-gray-500 uppercase tracking-wide">Daily Consumption</p>
                          <p className="text-lg font-semibold">{prediction.daily_consumption.toFixed(2)} {prediction.ingredient.unit}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase tracking-wide">Days Until Empty</p>
                          <p className="text-lg font-semibold">{prediction.days_until_empty}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase tracking-wide">Days Until Reorder</p>
                          <p className="text-lg font-semibold">{prediction.days_until_reorder}</p>
                        </div>
                      </div>
                      
                      <div className="mt-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-gray-500">Estimated runout date</span>
                          <span className="text-sm font-semibold">{prediction.estimated_runout_date}</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-3">
                          <div 
                            className={`h-3 rounded-full transition-all ${
                              prediction.status === 'critical' ? 'bg-red-600' :
                              prediction.status === 'warning' ? 'bg-orange-600' :
                              'bg-green-600'
                            }`}
                            style={{ width: `${Math.min(100, (prediction.days_until_empty / 90) * 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Purchase Orders Tab */}
        {activeTab === 'purchase-orders' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5 text-orange-600" />
                    Purchase Orders
                  </CardTitle>
                  <CardDescription>Manage your procurement and supplier orders</CardDescription>
                </div>
                <Button onClick={() => setShowPOForm(!showPOForm)}>
                  <Plus className="h-4 w-4 mr-2" />
                  New PO
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {purchaseOrders.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingCart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No purchase orders yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {purchaseOrders.map((po) => (
                    <div key={po.id} className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold text-lg">{po.po_number}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{po.branches.name}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            Created: {new Date(po.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                            po.status === 'draft' ? 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200' :
                            po.status === 'sent' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                            po.status === 'received' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}>
                            {po.status.toUpperCase()}
                          </span>
                          <p className="text-lg font-bold mt-2">{po.total_amount.toFixed(2)} EGP</p>
                        </div>
                      </div>
                      
                      {po.purchase_order_items && po.purchase_order_items.length > 0 && (
                        <div className="mt-4 space-y-2">
                          {po.purchase_order_items.map((item) => (
                            <div key={item.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                              <span className="text-sm">{item.ingredients.name}</span>
                              <span className="text-sm font-medium">{item.quantity} {item.ingredients.unit} × {item.unit_price.toFixed(2)} = {item.total_price.toFixed(2)} EGP</span>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {po.notes && (
                        <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-900 rounded text-sm">
                          <p className="font-medium mb-1">Notes:</p>
                          <p className="text-gray-600 dark:text-gray-400">{po.notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
