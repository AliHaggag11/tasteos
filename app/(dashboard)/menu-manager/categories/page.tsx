'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Edit, Trash2, ArrowLeft, ArrowUp, ArrowDown } from 'lucide-react'

interface Category {
  id: string
  name_en: string
  name_ar?: string
  description?: string
  display_order: number
  is_active: boolean
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name_en: '',
    name_ar: '',
    description: '',
    display_order: 0,
  })

  useEffect(() => {
    fetchCategories()
  }, [])

  async function fetchCategories() {
    setLoading(true)
    try {
      const res = await fetch('/api/menu/categories')
      const data = await res.json()
      
      if (!res.ok) {
        console.error('Failed to fetch categories:', data.error)
        setError(data.error || 'Failed to load categories')
        setCategories([])
        return
      }
      
      setCategories((data.categories || []).sort((a: Category, b: Category) => a.display_order - b.display_order))
      setError('')
    } catch (error) {
      console.error('Error fetching categories:', error)
      setError('Failed to load categories. Please refresh the page.')
      setCategories([])
    } finally {
      setLoading(false)
    }
  }

  async function createCategory() {
    if (!formData.name_en.trim()) {
      setError('Name (English) is required')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/menu/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name_en: formData.name_en.trim(),
          name_ar: formData.name_ar.trim() || undefined,
          description: formData.description.trim() || undefined,
          display_order: categories.length,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        fetchCategories()
        resetForm()
      } else {
        setError(data.error || 'Failed to create category')
      }
    } catch (error) {
      console.error('Error creating category:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function updateCategory(id: string) {
    try {
      const res = await fetch(`/api/menu/categories`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...formData }),
      })
      
      if (res.ok) {
        fetchCategories()
        setEditingId(null)
        resetForm()
      }
    } catch (error) {
      console.error('Error updating category:', error)
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm('Are you sure you want to delete this category?')) return
    
    try {
      const res = await fetch(`/api/menu/categories`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      
      if (res.ok) {
        fetchCategories()
      }
    } catch (error) {
      console.error('Error deleting category:', error)
    }
  }

  async function updateOrder(id: string, direction: 'up' | 'down') {
    const index = categories.findIndex((c) => c.id === id)
    if (index === -1) return
    
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= categories.length) return
    
    const category = categories[index]
    const swapCategory = categories[newIndex]
    
    try {
      await Promise.all([
        fetch(`/api/menu/categories`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: category.id, display_order: newIndex }),
        }),
        fetch(`/api/menu/categories`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: swapCategory.id, display_order: index }),
        }),
      ])
      
      fetchCategories()
    } catch (error) {
      console.error('Error updating order:', error)
    }
  }

  function resetForm() {
    setFormData({
      name_en: '',
      name_ar: '',
      description: '',
      display_order: 0,
    })
    setError('')
    setShowForm(false)
    setEditingId(null)
  }

  function startEdit(category: Category) {
    setFormData({
      name_en: category.name_en,
      name_ar: category.name_ar || '',
      description: category.description || '',
      display_order: category.display_order,
    })
    setEditingId(category.id)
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
            <Link href="/menu-manager">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">Manage Categories</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Organize your menu into categories
              </p>
            </div>
          </div>
          {!showForm && (
            <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Category
            </Button>
          )}
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Category' : 'New Category'}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name_en">Name (English) *</Label>
                  <Input
                    id="name_en"
                    value={formData.name_en}
                    onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                    placeholder="Appetizers"
                  />
                </div>
                <div>
                  <Label htmlFor="name_ar">Name (Arabic)</Label>
                  <Input
                    id="name_ar"
                    value={formData.name_ar}
                    onChange={(e) => setFormData({ ...formData, name_ar: e.target.value })}
                    placeholder="المقبلات"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Start your meal with these delicious options"
                  />
                </div>
                {error && (
                  <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-600 dark:text-red-400">
                    {error}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button 
                    onClick={editingId ? () => updateCategory(editingId) : createCategory}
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

        {loading ? (
          <div className="text-center py-12">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
            <p className="text-gray-600 dark:text-gray-400">Loading categories...</p>
          </div>
        ) : categories.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-24">
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
                No categories yet
              </p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Category
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {categories.map((category, index) => (
              <Card key={category.id}>
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => updateOrder(category.id, 'up')}
                        disabled={index === 0}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded disabled:opacity-50"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => updateOrder(category.id, 'down')}
                        disabled={index === categories.length - 1}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded disabled:opacity-50"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">{category.name_en}</h3>
                      {category.name_ar && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">{category.name_ar}</p>
                      )}
                      {category.description && (
                        <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">{category.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => startEdit(category)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => deleteCategory(category.id)}>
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

