# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains the **Nexus J** premium fashion e-commerce platform.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + framer-motion

## Project: Nexus J E-Commerce

A high-end luxury fashion e-commerce platform inspired by Marbella Muse's editorial aesthetic.

### Categories
- Women's Clothing
- Men's Clothing
- Kids' Clothing
- Shoes
- Jewellery
- Watches
- Accessories

### Frontend Pages (artifacts/nexusj)
- `/` - Home page: hero, featured products, category grid, brand marquee, new arrivals
- `/shop` - Shop: product grid with sidebar filters (category, gender, price, sort)
- `/product/:id` - Product detail: image gallery, variant selection, cart/wishlist, reviews, related
- `/category/:slug` - Category pages
- `/cart` - Shopping cart with quantities
- `/checkout` - Checkout form with shipping address
- `/order/:id` - Order confirmation
- `/wishlist` - Wishlist page

### Backend (artifacts/api-server)
Routes at `/api/*`:
- `GET /api/categories` - All categories with product count
- `GET /api/products` - Products with filters (category, gender, search, price, sort, pagination)
- `GET /api/products/:id` - Product detail with variants, images, related products
- `GET/POST /api/cart` - Cart management (session-based)
- `PUT/DELETE /api/cart/:itemId` - Update/remove cart items
- `GET/POST /api/wishlist` - Wishlist management
- `DELETE /api/wishlist/:productId` - Remove from wishlist
- `GET/POST /api/orders` - Orders
- `GET /api/orders/:id` - Order detail
- `GET/POST /api/products/:id/reviews` - Product reviews

### Database Schema (lib/db)
Tables: `categories`, `products`, `product_images`, `product_variants`, `cart_items`, `wishlist_items`, `orders`, `order_items`, `reviews`

### Seed Data
Run: `pnpm --filter @workspace/scripts run seed`
Seeds 28 products across 7 categories, with variants and reviews.

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── nexusj/             # React + Vite e-commerce frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
│   └── src/seed.ts         # Database seed script
└── ...
```

## Commands

- `pnpm --filter @workspace/scripts run seed` — seed database with sample products
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes
