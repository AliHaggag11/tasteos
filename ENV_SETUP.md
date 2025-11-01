# Environment Variables Setup

Copy this template into your `.env.local` file and fill in the values.

## Required Environment Variables

```env
# Supabase Configuration
# Get these from your Supabase project dashboard: https://supabase.com
# 1. Go to https://supabase.com/dashboard
# 2. Create a new project or select existing
# 3. Go to Settings > API
# 4. Copy the URL and keys
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Gemini AI Configuration
# Get your API key from: https://aistudio.google.com/app/apikey
# 1. Sign in with your Google account
# 2. Click "Create API Key"
# 3. Copy the key
GEMINI_API_KEY=your_gemini_api_key_here

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=TasteOS

# Encryption Secret
# Generate a random 32-character string for encrypting Paymob credentials
# On Windows PowerShell, run:
# -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
ENCRYPTION_SECRET=your_random_32_character_secret_key_here
```

## Setup Steps

### 1. Supabase Setup

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Create a new project (or use existing)
3. Once created, go to **Settings** > **API**
4. Copy these values:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Project API keys** > **anon/public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Project API keys** > **service_role** → `SUPABASE_SERVICE_ROLE_KEY`

5. Go to **SQL Editor** and run the migration file:
   - Copy contents from `supabase/migrations/001_initial_schema.sql`
   - Paste and execute in Supabase SQL Editor

### 2. Gemini AI Setup

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the generated key → `GEMINI_API_KEY`

### 3. Generate Encryption Secret

**Windows PowerShell:**
```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
```

**Or use online tool:**
https://www.random.org/strings/?num=1&len=32&digits=on&upperalpha=on&loweralpha=on&unique=on

### 4. App Configuration

- `NEXT_PUBLIC_APP_URL`: Keep as `http://localhost:3000` for development
- `NEXT_PUBLIC_APP_NAME`: Keep as `TasteOS` or customize

## Quick Start Template

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxxxx
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxxxx
GEMINI_API_KEY=AIxxxxxxx
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=TasteOS
ENCRYPTION_SECRET=abc123def456ghi789jkl012mno345pq
```

## Important Notes

- ⚠️ **Never commit** `.env.local` to git (it's already in `.gitignore`)
- 🔑 **Keep your API keys secure** - don't share them publicly
- 🔄 **Regenerate keys** if accidentally exposed
- 📝 The `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS - use carefully

## Testing Your Setup

Once configured, run:

```bash
npm run dev
```

Open http://localhost:3000 and you should see the landing page!

