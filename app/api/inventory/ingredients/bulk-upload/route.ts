import { NextResponse } from 'next/server'
import { getOrganization } from '@/lib/utils/org-context'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { z } from 'zod'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'

function getServiceClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  }
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

const ingredientRowSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  unit: z.string().min(1, 'Unit is required'),
  category: z.string().optional(),
  supplier: z.string().optional(),
})

function parseCSV(fileBuffer: Buffer): any[] {
  const csvText = fileBuffer.toString('utf-8')
  const result = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
    transform: (value) => value.trim(),
  })

  if (result.errors.length > 0) {
    throw new Error(`CSV parsing errors: ${result.errors.map(e => e.message).join(', ')}`)
  }

  return result.data
}

function parseXLSX(fileBuffer: Buffer): any[] {
  const workbook = XLSX.read(fileBuffer, { type: 'buffer' })
  const firstSheetName = workbook.SheetNames[0]
  const worksheet = workbook.Sheets[firstSheetName]
  const data = XLSX.utils.sheet_to_json(worksheet, {
    defval: '',
    raw: false,
  })

  return data.map((row: any) => {
    const cleanedRow: any = {}
    Object.keys(row).forEach((key) => {
      cleanedRow[key.trim()] = String(row[key] || '').trim()
    })
    return cleanedRow
  })
}

export async function POST(request: Request) {
  try {
    const org = await getOrganization()
    
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer())
    const fileName = file.name.toLowerCase()
    
    let rows: any[]
    
    if (fileName.endsWith('.csv')) {
      rows = parseCSV(fileBuffer)
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      rows = parseXLSX(fileBuffer)
    } else {
      return NextResponse.json({ error: 'Unsupported file type. Please use CSV or XLSX.' }, { status: 400 })
    }

    if (rows.length === 0) {
      return NextResponse.json({ error: 'File is empty or has no data rows' }, { status: 400 })
    }

    // Validate and normalize headers
    const expectedHeaders = ['name', 'unit', 'category', 'supplier']
    const firstRow = rows[0]
    const headers = Object.keys(firstRow).map(h => h.toLowerCase())
    
    const missingHeaders = ['name', 'unit'].filter(h => !headers.includes(h.toLowerCase()))
    if (missingHeaders.length > 0) {
      return NextResponse.json({ 
        error: `Missing required columns: ${missingHeaders.join(', ')}. Found columns: ${headers.join(', ')}` 
      }, { status: 400 })
    }

    // Validate and normalize data
    const validatedRows: z.infer<typeof ingredientRowSchema>[] = []
    const errors: Array<{ row: number; errors: string[] }> = []

    rows.forEach((row, index) => {
      // Normalize column names (case-insensitive)
      const normalizedRow: any = {}
      Object.keys(row).forEach(key => {
        const normalizedKey = key.toLowerCase().trim()
        normalizedRow[normalizedKey] = row[key]
      })

      const validation = ingredientRowSchema.safeParse(normalizedRow)
      
      if (validation.success) {
        validatedRows.push(validation.data)
      } else {
        errors.push({
          row: index + 2, // +2 because index is 0-based and we skip header row
          errors: validation.error.errors.map(e => `${e.path.join('.')}: ${e.message}`)
        })
      }
    })

    if (errors.length > 0 && validatedRows.length === 0) {
      return NextResponse.json({ 
        error: 'All rows have validation errors',
        details: errors 
      }, { status: 400 })
    }

    if (validatedRows.length === 0) {
      return NextResponse.json({ error: 'No valid rows to import' }, { status: 400 })
    }

    // Insert ingredients
    const supabase = getServiceClient()
    const ingredientsToInsert = validatedRows.map(row => ({
      organization_id: org.id,
      name: row.name,
      unit: row.unit,
      category: row.category || null,
      supplier: row.supplier || null,
    }))

    const { data: insertedIngredients, error: insertError } = await supabase
      .from('ingredients')
      .insert(ingredientsToInsert)
      .select()

    if (insertError) {
      console.error('Error inserting ingredients:', insertError)
      return NextResponse.json({ error: 'Failed to insert ingredients: ' + insertError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      imported: insertedIngredients.length,
      totalRows: rows.length,
      errors: errors.length > 0 ? errors : undefined,
      message: `Successfully imported ${insertedIngredients.length} ingredient(s).${errors.length > 0 ? ` ${errors.length} row(s) had errors.` : ''}`
    })
  } catch (error) {
    console.error('Error in bulk upload:', error)
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'Something went wrong during bulk upload' }, { status: 500 })
  }
}

