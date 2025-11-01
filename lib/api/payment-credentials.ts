import { createClient } from '@/lib/supabase/server'
import { encrypt, decrypt } from '@/lib/encryption'

export interface PaymentCredentials {
  api_key: string
  secret_key: string
  hmac_key: string
  public_key: string
  integration_ids: {
    card?: number
    wallet?: number
  }
}

export async function getPaymentCredentials(organizationId: string): Promise<PaymentCredentials | null> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('payment_credentials')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('is_active', true)
    .single()
  
  if (error || !data) return null
  
  // Decrypt credentials
  return {
    api_key: decrypt(data.api_key),
    secret_key: decrypt(data.secret_key),
    hmac_key: decrypt(data.hmac_key),
    public_key: decrypt(data.public_key),
    integration_ids: data.integration_ids as any,
  }
}

export async function savePaymentCredentials(
  organizationId: string,
  credentials: Partial<PaymentCredentials>
): Promise<void> {
  const supabase = await createClient()
  
  // Encrypt credentials
  const encrypted = {
    organization_id: organizationId,
    api_key: credentials.api_key ? encrypt(credentials.api_key) : undefined,
    secret_key: credentials.secret_key ? encrypt(credentials.secret_key) : undefined,
    hmac_key: credentials.hmac_key ? encrypt(credentials.hmac_key) : undefined,
    public_key: credentials.public_key ? encrypt(credentials.public_key) : undefined,
    integration_ids: credentials.integration_ids,
    is_active: true,
  }
  
  // Remove undefined values
  const cleaned = Object.fromEntries(
    Object.entries(encrypted).filter(([_, v]) => v !== undefined)
  )
  
  const { error } = await supabase
    .from('payment_credentials')
    .upsert(cleaned, { onConflict: 'organization_id' })
  
  if (error) throw error
}

