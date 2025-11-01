'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ChefHat, Plus, Trash2, ArrowLeft } from 'lucide-react'

interface MenuItem {
  id: string
  name_en: string
  name_ar?: string
}

interface Ingredient {
  id: string
  name: string
  unit: string
}

interface RecipeItem {
  id: string
  menu_item_id: string
  ingredient_id: string
  quantity: number
  ingredients: Ingredient
}

export default function RecipesPage() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [recipes, setRecipes] = useState<RecipeItem[]>([])
  const [selectedItem, setSelectedItem] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    ingredient_id: '',
    quantity: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (selectedItem) {
      fetchRecipes()
    }
  }, [selectedItem])

  async function fetchData() {
    setLoading(true)
    try {
      const [itemsRes, ingredientsRes] = await Promise.all([
        fetch('/api/menu/items'),
        fetch('/api/inventory/ingredients'),
      ])
      
      const itemsData = await itemsRes.json()
      const ingredientsData = await ingredientsRes.json()
      
      setMenuItems(itemsData.items || [])
      setIngredients(ingredientsData.ingredients || [])
      
      if (itemsData.items?.length > 0 && !selectedItem) {
        setSelectedItem(itemsData.items[0].id)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchRecipes() {
    if (!selectedItem) return
    
    try {
      const res = await fetch(`/api/inventory/recipes?menu_item_id=${selectedItem}`)
      const data = await res.json()
      setRecipes(data.recipes || [])
    } catch (error) {
      console.error('Error fetching recipes:', error)
    }
  }

  async function addRecipe() {
    if (!selectedItem) {
      setError('Please select a menu item')
      return
    }
    
    if (!formData.ingredient_id || !formData.quantity) {
      setError('Ingredient and quantity are required')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/inventory/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menu_item_id: selectedItem,
          ingredient_id: formData.ingredient_id,
          quantity: parseFloat(formData.quantity),
        }),
      })

      const data = await res.json()

      if (res.ok) {
        await fetchRecipes()
        setFormData({ ingredient_id: '', quantity: '' })
      } else {
        setError(data.error || 'Failed to add ingredient')
      }
    } catch (error) {
      console.error('Error adding recipe:', error)
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteRecipe(id: string) {
    if (!confirm('Are you sure you want to remove this ingredient from the recipe?')) return
    
    try {
      const res = await fetch('/api/inventory/recipes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      
      if (res.ok) {
        await fetchRecipes()
      }
    } catch (error) {
      console.error('Error deleting recipe item:', error)
    }
  }

  const selectedMenuItem = menuItems.find(item => item.id === selectedItem)

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <main className="mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link href="/app/menu-manager/items">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Items
                </Button>
              </Link>
            </div>
            <h1 className="text-3xl font-bold">Recipe Management</h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Map ingredients to menu items for automatic inventory tracking
            </p>
          </div>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Menu Item</CardTitle>
              <CardDescription>Choose the menu item to manage its recipe</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="max-w-md">
                <select
                  value={selectedItem}
                  onChange={(e) => setSelectedItem(e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900"
                >
                  <option value="">Select menu item</option>
                  {menuItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name_en} {item.name_ar && `(${item.name_ar})`}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          {selectedItem && (
            <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <ChefHat className="h-5 w-5 text-orange-600" />
                        Recipe for {selectedMenuItem?.name_en}
                      </CardTitle>
                      <CardDescription>
                        Define the ingredients needed to prepare this item
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <h3 className="text-lg font-semibold mb-4">Add Ingredient</h3>
                    {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded">{error}</div>}
                    
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label htmlFor="ingredient">Ingredient *</Label>
                        <select
                          id="ingredient"
                          value={formData.ingredient_id}
                          onChange={(e) => setFormData({ ...formData, ingredient_id: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        >
                          <option value="">Select ingredient</option>
                          {ingredients
                            .filter(ing => !recipes.some(r => r.ingredient_id === ing.id))
                            .map((ingredient) => (
                            <option key={ingredient.id} value={ingredient.id}>
                              {ingredient.name} ({ingredient.unit})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="quantity">Quantity *</Label>
                        <Input
                          id="quantity"
                          type="number"
                          step="0.001"
                          value={formData.quantity}
                          onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                          placeholder="e.g., 0.5"
                        />
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <Button onClick={addRecipe} disabled={submitting}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add to Recipe
                      </Button>
                    </div>
                  </div>

                  {recipes.length === 0 ? (
                    <div className="text-center py-12">
                      <ChefHat className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600 dark:text-gray-400">No ingredients added to this recipe yet</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200 dark:border-gray-800">
                            <th className="text-left py-3 px-4 font-semibold">Ingredient</th>
                            <th className="text-left py-3 px-4 font-semibold">Quantity</th>
                            <th className="text-right py-3 px-4 font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recipes.map((recipe) => (
                            <tr key={recipe.id} className="border-b border-gray-200 dark:border-gray-800">
                              <td className="py-3 px-4">{recipe.ingredients.name}</td>
                              <td className="py-3 px-4">
                                {recipe.quantity} {recipe.ingredients.unit}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <Button variant="ghost" size="sm" onClick={() => deleteRecipe(recipe.id)}>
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
            </>
          )}
        </div>

        {!selectedItem && (
          <Card>
            <CardContent>
              <div className="text-center py-12">
                <ChefHat className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">Select a menu item to manage its recipe</p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}

