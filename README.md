# TasteOS - Smart F&B Operating System

A unified SaaS platform for restaurants, cafés, and food trucks that combines smart menus, order automation, AI insights, loyalty programs, and real-time customer feedback — all in one sleek system.

## 🚀 Features

### 9 Core Modules

1. **Smart QR Menus** - Modern, multilingual digital menus with beautiful layouts
2. **Instant Ordering & Payments** - Customers order and pay directly from their phone
3. **AI Menu Insights** - Auto-learn from ordering trends and optimize performance
4. **AI Recommender** - Suggest dishes in real-time based on customer preferences
5. **Loyalty System** - Digital loyalty cards with automated point tracking
6. **Auto-Inventory Tracking** - Track ingredients and get low stock notifications
7. **Multi-Branch Management** - Manage all branches from one unified dashboard
8. **Marketing Automation** - Send targeted offers via WhatsApp, SMS, or email
9. **Feedback Wall** - Public reviews with AI sentiment analysis

## 🛠️ Tech Stack

- **Frontend**: Next.js 16 + TypeScript + Tailwind CSS 4
- **Backend**: Supabase (PostgreSQL + Auth + Realtime)
- **AI**: Google Gemini 2.5 Flash
- **Payments**: Paymob (Egypt)
- **Animations**: Framer Motion
- **Hosting**: Vercel

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account
- Gemini API key

## 🔧 Setup

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd tasteos
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env.local` file in the root directory:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# App Settings
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=TasteOS

# Encryption (for Paymob credentials)
ENCRYPTION_SECRET=your_random_32_character_secret_key_here
```

### 4. Set up Supabase

Run the database migration:

```bash
# Apply the migration to your Supabase project
# Use the Supabase dashboard or CLI to run supabase/migrations/001_initial_schema.sql
```

### 5. Run the development server

```bash
npm run dev
```

Access the application:
- **Landing page**: http://localhost:3000
- **App dashboard**: http://localhost:3000/app  
- **Public menu (Blimey)**: http://localhost:3000/menu (with organization context)

**Note**: The app uses subdomain-based multi-tenancy. In production, each restaurant has its own subdomain (e.g., `blimey.tasteos.app`). For local development, the app works without subdomains by inferring organization context from menu items.

## 📁 Project Structure

```
tasteos/
├── app/
│   ├── (landing)/          # Marketing site
│   ├── (dashboard)/        # Protected dashboard pages
│   ├── (public)/           # Public-facing tenant pages
│   ├── (auth)/             # Authentication pages
│   ├── api/                # API routes
│   └── layout.tsx
├── components/
│   ├── ui/                 # Reusable UI components
│   ├── menu/               # Menu components
│   ├── dashboard/          # Dashboard components
│   └── marketing/          # Marketing components
├── lib/
│   ├── supabase/           # Supabase clients
│   ├── ai/                 # Gemini integration
│   ├── payments/           # Paymob integration
│   ├── notifications/      # WhatsApp/SMS/Email
│   └── utils/              # Utility functions
├── types/                  # TypeScript definitions
├── supabase/
│   └── migrations/         # Database migrations
└── proxy.ts                # Request proxy & subdomain routing
```

## 🔐 Authentication

TasteOS uses Supabase Auth with:
- Magic link (passwordless)
- Email/password
- Role-based access control (Owner, Manager, Staff)

## 🏢 Multi-Tenancy

Each restaurant gets its own subdomain:
- `bistrobella.tasteos.app` - Restaurant's public menu
- `app.tasteos.app` - Dashboard login

## 🚢 Deployment

The project is optimized for Vercel deployment:

```bash
npm run build
vercel --prod
```

Configure wildcard subdomain in Vercel:
- `*.tasteos.app` → Production environment
- `www.tasteos.app` → Landing page
- `app.tasteos.app` → Dashboard

## 📝 License

MIT

## 👥 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
