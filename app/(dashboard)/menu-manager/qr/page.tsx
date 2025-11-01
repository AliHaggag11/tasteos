'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeft, Plus, QrCode, Download, Trash2, X } from 'lucide-react'
import jsPDF from 'jspdf'
import QRCode from 'qrcode'

interface Branch {
  id: string
  name: string
}

interface Table {
  id: string
  table_number: string
  qr_code_url: string
  qr_scan_count: number
  last_scan_at?: string
  created_at: string
  branches: Branch
  renderedQrCode?: string
}

export default function QRCodePage() {
  const [tables, setTables] = useState<Table[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState<string>('')
  const [tableNumber, setTableNumber] = useState('')

  useEffect(() => {
    fetchData()
    fetchBranches()
  }, [])

  async function fetchBranches() {
    try {
      const res = await fetch('/api/branches')
      const data = await res.json()
      setBranches(data.branches || [])
    } catch (error) {
      console.error('Error fetching branches:', error)
    }
  }

  async function fetchData() {
    try {
      const url = selectedBranch 
        ? `/api/tables/qr?branch_id=${selectedBranch}` 
        : '/api/tables/qr'
      const res = await fetch(url)
      const data = await res.json()
      
      // Generate QR codes for tables that don't have base64 data
      const tablesWithQr = await Promise.all(
        (data.tables || []).map(async (table: Table) => {
          // Check if qr_code_url is a base64 data URL or a legacy format
          if (!table.qr_code_url || !table.qr_code_url.startsWith('data:image')) {
            // Generate QR code for legacy format like /qr/downtown-table-1
            // or use the menu URL format
            const qrUrl = table.qr_code_url?.startsWith('/qr/') 
              ? `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}${table.qr_code_url}`
              : `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/menu?table=${table.branches.id}-${table.table_number}`
            
            try {
              const qrDataUrl = await QRCode.toDataURL(qrUrl)
              return { ...table, renderedQrCode: qrDataUrl }
            } catch (error) {
              console.error('Error generating QR code:', error)
              return table
            }
          }
          return table
        })
      )
      
      setTables(tablesWithQr)
    } catch (error) {
      console.error('Error fetching tables:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [selectedBranch])

  async function createTable() {
    if (!selectedBranch || !tableNumber.trim()) {
      alert('Please select a branch and enter a table number')
      return
    }

    try {
      const res = await fetch('/api/tables/qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branch_id: selectedBranch,
          table_number: tableNumber.trim(),
        }),
      })

      const data = await res.json()

      if (res.ok) {
        fetchData()
        setTableNumber('')
        setShowForm(false)
      } else {
        alert(data.error || 'Failed to create table')
      }
    } catch (error) {
      console.error('Error creating table:', error)
      alert('Failed to create table')
    }
  }

  function downloadQRCode(qrCodeDataURL: string, tableNumber: string) {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [100, 100],
    })

    // Add QR code image (scaled to fit)
    const img = new Image()
    img.src = qrCodeDataURL
    img.onload = () => {
      pdf.addImage(qrCodeDataURL, 'PNG', 10, 10, 80, 80)
      pdf.setFontSize(14)
      pdf.text(`Table ${tableNumber}`, 50, 95, { align: 'center' })
      pdf.save(`table-${tableNumber}-qr.pdf`)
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
              <h1 className="text-3xl font-bold">QR Code Generator</h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Generate QR codes for your tables
              </p>
            </div>
          </div>
          {!showForm && branches.length > 0 && (
            <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Generate QR Code
            </Button>
          )}
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Create New QR Code</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="branch">Branch</Label>
                  <select
                    id="branch"
                    value={selectedBranch}
                    onChange={(e) => setSelectedBranch(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select branch</option>
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="tableNumber">Table Number</Label>
                  <Input
                    id="tableNumber"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="Table 1"
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={createTable}>Generate QR Code</Button>
                  <Button variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {branches.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-24">
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
                No branches found. Create a branch first.
              </p>
              <Link href="/branches">
                <Button>Go to Branches</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-600 border-t-transparent mx-auto" />
            <p className="text-gray-600 dark:text-gray-400">Loading QR codes...</p>
          </div>
        ) : tables.length === 0 && branches.length > 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-24">
              <QrCode className="h-16 w-16 text-gray-400 mb-4" />
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
                No QR codes yet
              </p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Generate Your First QR Code
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => (
              <Card key={table.id}>
                <CardContent className="p-6">
                  <div className="text-center">
                    {(table.renderedQrCode || table.qr_code_url) && (
                      <img
                        src={table.renderedQrCode || table.qr_code_url}
                        alt={`QR Code for Table ${table.table_number}`}
                        className="w-full h-auto mb-4 rounded-lg border border-gray-200"
                      />
                    )}
                    <h3 className="text-lg font-semibold mb-2">
                      {table.branches?.name || 'Branch'} - Table {table.table_number}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      Scans: {table.qr_scan_count}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadQRCode(table.renderedQrCode || table.qr_code_url, table.table_number)}
                        className="flex-1"
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Download PDF
                      </Button>
                    </div>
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

