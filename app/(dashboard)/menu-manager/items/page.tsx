'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Edit, Trash2, ArrowLeft, X } from 'lucide-react'

interface Category {
  id: string
  name_en: string
  name_ar?: string
}

interface MenuItem {
  id: string
  name_en: string
  name_ar?: string
  description_en?: string
  description_ar?: string
  price: number
  cost_price?: number
  image_url?: string
  is_available: boolean
  is_vegetarian: boolean
  is_vegan: boolean
  is_gluten_free: boolean
  category_id: string
  categories: Category
}

export default function MenuItemsPage() {
  const [items, setItems] = useState<MenuItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [formData, setFormData] = useState({
    name_en: '',
    name_ar: '',
    description_en: '',
    description_ar: '',
    price: '',
    cost_price: '',
    category_id: '',
    image_url: '',
    is_vegetarian: false,
    is_vegan: false,
    is_gluten_free: false,
  })

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      const [itemsRes, categoriesRes] = await Promise.all([
        fetch('/api/menu/items'),
        fetch('/api/menu/categories'),
      ])
      
      const itemsData = await itemsRes.json()
      const categoriesData = await categoriesRes.json()
      
      setItems(itemsData.items || [])
      setCategories(categoriesData.categories || [])
      if (categoriesData.categories?.length > 0 && !selectedCategory) {
        setSelectedCategory(categoriesData.categories[0].id)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function createItem() {
    if (!formData.name_en.trim()) {
      setError('Name (English) is required')
      return
    }
    
    if (!formData.category_id) {
      setError('Please select a category')
      return
    }
    
    if (!formData.price || parseFloat(formData.price) <= 0) {
      setError('Please enter a valid price')
      return
    }

    setError('')
    setSubmitting(true)
    
    try {
      const res = await fetch('/api/menu/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name_en: formData.name_en.trim(),
          name_ar: formData.name_ar.trim() || undefined,
          description_en: formData.description_en.trim() || undefined,
          description_ar: formData.description_ar.trim() || undefined,
          price: parseFloat(formData.price),
          cost_price: formData.cost_price ? parseFloat(formData.cost_price) : undefined,
          category_id: formData.category_id,
          image_url: formData.image_url.trim() || undefined,
          is_vegetarian: formData.is_vegetarian,
          is_vegan: formData.is_vegan,
          is_gluten_free: formData.is_gluten_free,
        }),
      })

      const data = await res.json()
      
      if (res.ok) {
        fetchData()
        resetForm()
      } else {
        setError(data.error || 'Failed to create menu item')
      }
    } catch (error) {
      console.error('Error creating item:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function updateItem(id: string) {
    try {
      const res = await fetch('/api/menu/items', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          ...formData,
          price: parseFloat(formData.price),
          cost_price: formData.cost_price ? parseFloat(formData.cost_price) : undefined,
        }),
      })
      
      if (res.ok) {
        fetchData()
        resetForm()
      }
    } catch (error) {
      console.error('Error updating item:', error)
    }
  }

  async function deleteItem(id: string) {
    if (!confirm('Are you sure you want to delete this item?')) return
    
    try {
      const res = await fetch('/api/menu/items', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      
      if (res.ok) {
        fetchData()
      }
    } catch (error) {
      console.error('Error deleting item:', error)
    }
  }

  function resetForm() {
    setFormData({
      name_en: '',
      name_ar: '',
      description_en: '',
      description_ar: '',
      price: '',
      cost_price: '',
      category_id: selectedCategory,
      image_url: '',
      is_vegetarian: false,
      is_vegan: false,
      is_gluten_free: false,
    })
    setError('')
    setShowForm(false)
    setEditingId(null)
  }

  function startEdit(item: MenuItem) {
    setFormData({
      name_en: item.name_en,
      name_ar: item.name_ar || '',
      description_en: item.description_en || '',
      description_ar: item.description_ar || '',
      price: item.price.toString(),
      cost_price: item.cost_price?.toString() || '',
      category_id: item.category_id,
      image_url: item.image_url || '',
      is_vegetarian: item.is_vegetarian,
      is_vegan: item.is_vegan,
      is_gluten_free: item.is_gluten_free,
    })
    setEditingId(item.id)
    setShowForm(true)
  }

  const filteredItems = selectedCategory
    ? items.filter((item) => item.category_id === selectedCategory)
    : items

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
            <Link href="/menu-manager">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">Manage Menu Items</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Add and edit menu items
              </p>
            </div>
          </div>
          {!showForm && (
            <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Item
            </Button>
          )}
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{editingId ? 'Edit Menu Item' : 'New Menu Item'}</CardTitle>
              <Button variant="outline" size="sm" onClick={resetForm}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="name_en">Name (English) *</Label>
                  <Input
                    id="name_en"
                    value={formData.name_en}
                    onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                    placeholder="Grilled Chicken Burger"
                  />
                </div>
                <div>
                  <Label htmlFor="name_ar">Name (Arabic)</Label>
                  <Input
                    id="name_ar"
                    value={formData.name_ar}
                    onChange={(e) => setFormData({ ...formData, name_ar: e.target.value })}
                    placeholder="برجر دجاج مشوي"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="description_en">Description (English)</Label>
                  <Input
                    id="description_en"
                    value={formData.description_en}
                    onChange={(e) => setFormData({ ...formData, description_en: e.target.value })}
                    placeholder="Juicy grilled chicken with fresh vegetables"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="description_ar">Description (Arabic)</Label>
                  <Input
                    id="description_ar"
                    value={formData.description_ar}
                    onChange={(e) => setFormData({ ...formData, description_ar: e.target.value })}
                    placeholder="دجاج مشوي طري مع خضار طازجة"
                  />
                </div>
                <div>
                  <Label htmlFor="category_id">Category *</Label>
                  <select
                    id="category_id"
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name_en}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="price">Price (EGP) *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="99.99"
                  />
                </div>
                <div>
                  <Label htmlFor="cost_price">Cost Price (EGP)</Label>
                  <Input
                    id="cost_price"
                    type="number"
                    step="0.01"
                    value={formData.cost_price}
                    onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                    placeholder="45.00"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="image_url">Image URL</Label>
                  <Input
                    id="image_url"
                    type="url"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
                <div className="md:col-span-2">
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.is_vegetarian}
                        onChange={(e) => setFormData({ ...formData, is_vegetarian: e.target.checked })}
                        className="w-4 h-4"
                      />
                      <span>Vegetarian</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.is_vegan}
                        onChange={(e) => setFormData({ ...formData, is_vegan: e.target.checked })}
                        className="w-4 h-4"
                      />
                      <span>Vegan</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.is_gluten_free}
                        onChange={(e) => setFormData({ ...formData, is_gluten_free: e.target.checked })}
                        className="w-4 h-4"
                      />
                      <span>Gluten Free</span>
                    </label>
                  </div>
                </div>
                {error && (
                  <div className="md:col-span-2 rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600 dark:text-red-400">
                    {error}
                  </div>
                )}
                <div className="md:col-span-2 flex gap-2">
                  <Button 
                    onClick={editingId ? () => updateItem(editingId) : createItem}
                    disabled={submitting}
                  >
                    {submitting ? 'Creating...' : editingId ? 'Update' : 'Create'}
                  </Button>
                  <Button variant="outline" onClick={resetForm} disabled={submitting}>
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Category Filter */}
        {categories.length > 0 && (
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => setSelectedCategory('')}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${
                !selectedCategory
                  ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Items
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${
                  selectedCategory === category.id
                    ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {category.name_en}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
            <p className="text-gray-600 dark:text-gray-400">Loading items...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-24">
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
                No items yet
              </p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Item
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <Card key={item.id}>
                <CardContent className="p-6">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name_en}
                      className="w-full h-48 object-cover rounded-lg mb-4"
                    />
                  )}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">{item.name_en}</h3>
                      {item.name_ar && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">{item.name_ar}</p>
                      )}
                    </div>
                    <span className="text-xl font-bold text-orange-600">{item.price} EGP</span>
                  </div>
                  {item.description_en && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                      {item.description_en}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {item.is_vegetarian && (
                      <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">Vegetarian</span>
                    )}
                    {item.is_vegan && (
                      <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">Vegan</span>
                    )}
                    {item.is_gluten_free && (
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">Gluten Free</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => startEdit(item)} className="flex-1">
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => deleteItem(item.id)}>
                      <Trash2 className="h-4 w-4 text-red-600" />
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

