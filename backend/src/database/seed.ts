/**
 * Idempotent database seed — `npm run db:seed`.
 *
 * Safe to run any number of times:
 *   - Demo users are created through the Supabase Admin API; existing
 *     accounts are detected ("User already registered") and their
 *     public.users role is re-confirmed instead of failing.
 *   - Products are inserted only when no row with the same name exists;
 *     existing rows are never modified or deleted.
 *
 * Requires SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env.
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env (same convention as src/config/database.ts)
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error(
    '❌ Missing SUPABASE_URL / SUPABASE_SERVICE_KEY in backend/.env — cannot seed.'
  );
  process.exit(1);
}

// Service-role client: bypasses RLS so seeding works without toggling policies.
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface SeedUser {
  email: string;
  password: string;
  name: string;
  role: 'ADMIN' | 'USER';
}

interface SeedProduct {
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  inStock: boolean;
  stockCount: number;
  rating: number;
  reviewCount: number;
}

const DEMO_USERS: SeedUser[] = [
  {
    email: 'admin@gmail.com',
    password: 'demo123456',
    name: 'Demo Admin',
    role: 'ADMIN',
  },
  {
    email: 'user@gmail.com',
    password: 'demo123456',
    name: 'Demo User',
    role: 'USER',
  },
];

/** Create missing demo users and (re-)confirm their public.users role. */
async function ensureDemoUsers(): Promise<void> {
  console.log('👤 Seeding demo users…');
  for (const demoUser of DEMO_USERS) {
    const { error } = await supabase.auth.admin.createUser({
      email: demoUser.email,
      password: demoUser.password,
      user_metadata: { name: demoUser.name, role: demoUser.role },
      email_confirm: true,
    });

    if (error) {
      if (/already (been )?registered/i.test(error.message)) {
        console.log(`   ↺ ${demoUser.email} already exists — skipping create`);
      } else {
        console.error(`   ✗ ${demoUser.email}: ${error.message}`);
        continue;
      }
    } else {
      console.log(`   + created ${demoUser.email} (${demoUser.role})`);
    }

    // Sync the role in public.users (Phase A: roles are read from the DB,
    // never from client-writable JWT metadata).
    const { data: listData, error: listError } =
      await supabase.auth.admin.listUsers();
    if (listError) {
      console.error(
        `   ✗ could not list auth users for role sync: ${listError.message}`
      );
      continue;
    }
    const authUser = (listData?.users ?? []).find(
      candidate => candidate.email === demoUser.email
    );
    if (!authUser) {
      console.warn(`   ⚠ no auth user for ${demoUser.email}; role not synced`);
      continue;
    }

    const { error: updateError } = await supabase
      .from('users')
      .update({ role: demoUser.role })
      .eq('id', authUser.id);
    if (updateError) {
      console.error(
        `   ✗ failed to set role for ${demoUser.email}: ${updateError.message}`
      );
      continue;
    }
    console.log(`   ✓ ${demoUser.email} role confirmed as ${demoUser.role}`);
  }
}

const unsplash = (photoId: string): string =>
  `https://images.unsplash.com/${photoId}?w=500&h=500&fit=crop&auto=format`;

/**
 * Product catalog — mirrors the live demo data (SEEDING_GUIDE.md catalog plus
 * the tech products introduced by reset-users-and-products.sql and
 * add-tech-product-under-50.sql).
 */
const PRODUCTS: SeedProduct[] = [
  {
    name: 'Wireless Bluetooth Headphones',
    description:
      'Over-ear wireless headphones with active noise cancellation, 30-hour battery life, and plush memory-foam cushions for all-day listening.',
    price: 199.99,
    image: unsplash('photo-1505740420928-5e560c06d30e'),
    category: 'Electronics',
    inStock: true,
    stockCount: 150,
    rating: 4.7,
    reviewCount: 2341,
  },
  {
    name: 'Smart Fitness Watch',
    description:
      'Lightweight fitness watch with heart-rate tracking, sleep analysis, GPS, and a week-long battery. Water resistant for everyday use.',
    price: 149.99,
    image: unsplash('photo-1546868871-7041f2a55e12'),
    category: 'Electronics',
    inStock: true,
    stockCount: 200,
    rating: 4.5,
    reviewCount: 1876,
  },
  {
    name: 'Ultra HD 4K Monitor',
    description:
      '27-inch 4K IPS monitor with HDR10, 99% sRGB coverage, and USB-C single-cable docking. Ideal for creators and developers.',
    price: 399.99,
    image: unsplash('photo-1527443224154-c4a3942d3acf'),
    category: 'Electronics',
    inStock: true,
    stockCount: 80,
    rating: 4.8,
    reviewCount: 943,
  },
  {
    name: 'Gaming Mechanical Keyboard',
    description:
      'Hot-swappable mechanical keyboard with per-key RGB lighting, dedicated media keys, and a detachable braided USB-C cable.',
    price: 129.99,
    image: unsplash('photo-1587829741301-dc798b83add3'),
    category: 'Electronics',
    inStock: true,
    stockCount: 120,
    rating: 4.6,
    reviewCount: 1522,
  },
  {
    name: 'Wireless Gaming Mouse',
    description:
      'Low-latency wireless gaming mouse with 16,000 DPI sensor, six programmable buttons, and up to 70 hours of battery life.',
    price: 89.99,
    image: unsplash('photo-1527864550417-7fd91fc51a46'),
    category: 'Electronics',
    inStock: true,
    stockCount: 300,
    rating: 4.4,
    reviewCount: 2150,
  },
  {
    name: 'Premium Office Chair',
    description:
      'Ergonomic office chair with adjustable lumbar support, 4D armrests, breathable mesh back, and a comfortable high-density foam seat.',
    price: 299.99,
    image: unsplash('photo-1580480055273-228ff5388ef8'),
    category: 'Furniture',
    inStock: true,
    stockCount: 45,
    rating: 4.7,
    reviewCount: 678,
  },
  {
    name: 'Smart Home Security Camera',
    description:
      '1080p indoor/outdoor security camera with motion zones, two-way audio, night vision, and cloud or local recording options.',
    price: 79.99,
    image: unsplash('photo-1558002038-1055907df827'),
    category: 'Electronics',
    inStock: false,
    stockCount: 0,
    rating: 4.3,
    reviewCount: 512,
  },
  {
    name: 'Portable SSD 1TB',
    description:
      'Pocket-sized 1TB portable SSD with USB 3.2 Gen 2 speeds up to 1050 MB/s, shock resistance, and hardware encryption.',
    price: 159.99,
    image: unsplash('photo-1591488320449-011701bb6fe4'),
    category: 'Electronics',
    inStock: true,
    stockCount: 90,
    rating: 4.8,
    reviewCount: 1105,
  },
  {
    name: 'Premium Noise-Canceling Earbuds',
    description:
      'True-wireless earbuds with adaptive noise cancellation, transparency mode, wireless charging case, and IPX5 water resistance.',
    price: 149.99,
    image: unsplash('photo-1590658268037-6bf12165a8df'),
    category: 'Electronics',
    inStock: true,
    stockCount: 175,
    rating: 4.6,
    reviewCount: 1893,
  },
  {
    name: 'USB-C to Lightning Cable',
    description:
      'High-speed 6ft USB-C to Lightning cable with MFi certification. Fast charging and data sync compatible with iPhone 12 and newer models.',
    price: 29.99,
    image: unsplash('photo-1583394838336-acd977736f90'),
    category: 'Electronics',
    inStock: true,
    stockCount: 500,
    rating: 4.6,
    reviewCount: 1240,
  },
  {
    name: 'Bluetooth Wireless Earbuds',
    description:
      'True wireless earbuds with 6-hour battery life, IPX4 water resistance, and crystal clear sound quality. Comes with charging case.',
    price: 39.99,
    image: unsplash('photo-1572569511254-d8f925fe2cbb'),
    category: 'Electronics',
    inStock: true,
    stockCount: 300,
    rating: 4.4,
    reviewCount: 890,
  },
  {
    name: 'Wireless Phone Charger Pad',
    description:
      '15W fast wireless charging pad compatible with iPhone and Android. Sleek design with LED indicator and foreign object detection.',
    price: 24.99,
    image: unsplash('photo-1609592047672-0aa9ed57ad5b'),
    category: 'Electronics',
    inStock: true,
    stockCount: 200,
    rating: 4.5,
    reviewCount: 650,
  },
  {
    name: 'Smart LED Light Bulb',
    description:
      'WiFi-enabled multicolor smart LED bulb. Works with Alexa and Google Assistant. Adjustable brightness, energy efficient, and app-controlled scheduling.',
    price: 19.99,
    image: unsplash('photo-1605419589330-0b6dede4c265'),
    category: 'Electronics',
    inStock: true,
    stockCount: 400,
    rating: 4.7,
    reviewCount: 320,
  },
];

/** Insert only products that do not exist yet (idempotent by name). */
async function ensureProducts(): Promise<void> {
  console.log('📦 Seeding product catalog…');
  let created = 0;
  let skipped = 0;

  for (const product of PRODUCTS) {
    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('name', product.name)
      .maybeSingle();

    if (existing) {
      skipped += 1;
      continue;
    }

    const { error } = await supabase.from('products').insert({
      name: product.name,
      description: product.description,
      price: product.price,
      image: product.image,
      category: product.category,
      in_stock: product.inStock,
      stock_count: product.stockCount,
      rating: product.rating,
      review_count: product.reviewCount,
    });

    if (error) {
      console.error(`   ✗ ${product.name}: ${error.message}`);
      continue;
    }
    created += 1;
    console.log(`   + ${product.name}`);
  }

  console.log(
    `   → products: ${created} inserted, ${skipped} already present, ${PRODUCTS.length} total in catalog`
  );
}

async function main(): Promise<void> {
  console.log('🌱 DE-Commerce seed (idempotent) starting…\n');
  await ensureDemoUsers();
  await ensureProducts();

  const { count: productCount } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true });

  console.log('\n🎉 Seed complete.');
  console.log('   Demo logins: admin@gmail.com / user@gmail.com (demo123456)');
  console.log(`   Products in database: ${productCount ?? 'unknown'}`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`\n❌ Seed failed: ${message}`);
    process.exit(1);
  });
