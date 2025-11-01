# Supabase Email Setup Guide

## Issue: Not Receiving Magic Link Emails

If you're not receiving magic link emails, follow these steps:

## 1. Configure Supabase Email Settings

### For Development (Local Testing):

Supabase has a built-in development email service. Check your Supabase project logs:

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Authentication** > **Email Templates**
4. Check that email templates are enabled
5. Go to **Authentication** > **URL Configuration**
6. Add your redirect URLs:
   - `http://localhost:3000/api/auth/callback`
   - `http://localhost:3000/**`

### Option 1: Use Supabase Development Email (Recommended for Dev)

Supabase sends emails to a development inbox:

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** > **Users**
3. When you request a magic link, check:
   - The user's email in the Users table
   - The project logs (bottom of dashboard)
   - Sometimes the email will be shown in the console

### Option 2: Configure Custom SMTP (For Production)

1. Go to **Project Settings** > **Auth**
2. Scroll to **SMTP Settings**
3. Configure your email provider:
   - Gmail: Use App Password
   - SendGrid, Mailgun, or other SMTP providers
4. Test the email configuration

### Option 3: Enable Email Debugging

1. Go to **Project Settings** > **Auth**
2. Enable **"Enable Email Debugging"**
3. Check logs in **Project Logs** > **Auth Logs**

## 2. Verify Redirect URLs

Make sure your redirect URLs are configured:

1. Go to **Authentication** > **URL Configuration**
2. Add these **Site URL**:
   - `http://localhost:3000` (Development)
   - Your production URL (Production)
3. Add these **Redirect URLs**:
   - `http://localhost:3000/api/auth/callback`
   - `http://localhost:3000/**`
   - Your production callback URLs

## 3. Check Email Templates

1. Go to **Authentication** > **Email Templates**
2. Make sure "Magic Link" template is enabled
3. You can customize the email template if needed

## 4. Test in Development

For quick testing, you can:

1. Check Supabase logs for the magic link
2. Use the Supabase CLI to view emails: `supabase auth test email`
3. Temporarily disable email confirmation in:
   - **Authentication** > **Email Auth** > **Disable Email Confirmations**

## 5. Common Issues

### Emails Going to Spam
- Check your spam/junk folder
- Whitelist emails from `@supabase.co`

### Email Not Sending
- Check Supabase project logs
- Verify SMTP configuration
- Check email rate limits

### Redirect URL Mismatch
- Ensure redirect URL in code matches Supabase settings
- Check `NEXT_PUBLIC_APP_URL` environment variable

## Quick Fix for Development

If you just want to test locally:

1. Go to **Authentication** > **Policies**
2. Temporarily disable email confirmation (development only!)
3. Use password signup/login instead
4. Or check Supabase dashboard logs for the magic link token

## Production Setup

For production, you must:
1. Configure custom SMTP
2. Set proper redirect URLs
3. Enable email confirmations
4. Test email delivery

