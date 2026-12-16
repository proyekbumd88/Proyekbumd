# BUMD Finance ERP

A web-based financial management and accounting system for a Perumda managing government land contributed as regional government capital.

## Stack
- React + TypeScript + Vite
- Supabase Auth / PostgreSQL
- Vercel deployment
- Indonesian locale, IDR, Asia/Jakarta

## Current implementation status
This repository starts with the application shell and authentication configuration. It does not seed demo financial data and does not write to the database until the existing Supabase schema has a reviewed authorization model.

## Environment variables
Set these in Vercel Project Settings and local `.env.local`:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Never put a Supabase service-role or secret key in a browser-exposed `VITE_*` variable.

## Database integration gate
The existing Supabase project has private business schemas and RLS enabled. At inspection time, no RLS policies were found for the business tables, and the business schemas are not granted to `anon` or `authenticated`. Keep business CRUD disabled until access policies and API exposure are designed and tested.

## Development
```bash
npm install
npm run dev
```
