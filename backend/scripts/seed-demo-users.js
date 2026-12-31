/**
 * Demo User Seeding Script
 * 
 * Creates demo users in Supabase using the Admin API to bypass email confirmation.
 * This allows reviewers to immediately test the application without email verification.
 */

/* eslint-env node */
/* global process, console */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase configuration in .env file')
  console.error('Required: SUPABASE_URL, SUPABASE_SERVICE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

const demoUsers = [
  {
    email: 'admin@gmail.com',
    password: 'demo123456',
    user_metadata: {
      name: 'Demo Admin',
      role: 'ADMIN'
    },
    email_confirm: true // Skip email confirmation
  },
  {
    email: 'user@gmail.com', 
    password: 'demo123456',
    user_metadata: {
      name: 'Demo User',
      role: 'USER'
    },
    email_confirm: true // Skip email confirmation
  }
]

// Phase A: authorization roles are read from public.users, never from JWT
// user_metadata (which is client-writable). The handle_new_user trigger
// mirrors every signup as 'USER'; this helper keeps demo account roles in
// sync via the service-role client.
async function ensureUserRole(email, role) {
  const { data, error } = await supabase.auth.admin.listUsers()
  if (error) {
    console.error(`❌ Could not list auth users to sync role for ${email}:`, error.message)
    return
  }
  const authUser = (data?.users ?? []).find(u => u.email === email)
  if (!authUser) {
    console.warn(`⚠️  Auth user ${email} not found; skipping role sync`)
    return
  }

  const { error: updateError } = await supabase
    .from('users')
    .update({ role })
    .eq('id', authUser.id)

  if (updateError) {
    console.error(`❌ Failed to set role for ${email}:`, updateError.message)
    return
  }

  const { data: row } = await supabase
    .from('users')
    .select('id, role')
    .eq('id', authUser.id)
    .maybeSingle()

  if (!row) {
    console.warn(`⚠️  No public.users row for ${email} — run 001_auth_hardening.sql first`)
    return
  }
  console.log(`✅ ${email} role confirmed as ${row.role} in public.users`)
}

async function seedDemoUsers() {
  console.log('🌱 Creating demo users for reviewer testing...\n')

  for (const userData of demoUsers) {
    try {
      console.log(`Creating user: ${userData.email}`)
      
      const { data, error } = await supabase.auth.admin.createUser({
        email: userData.email,
        password: userData.password,
        user_metadata: userData.user_metadata,
        email_confirm: userData.email_confirm
      })

      if (error) {
        if (error.message.includes('User already registered')) {
          console.log(`⚠️  User ${userData.email} already exists - skipping`)
        } else {
          console.error(`❌ Failed to create ${userData.email}:`, error.message)
        }
      } else {
        console.log(`✅ Successfully created: ${userData.email}`)
        console.log(`   - Name: ${userData.user_metadata.name}`)
        console.log(`   - Role: ${userData.user_metadata.role}`)
        console.log(`   - ID: ${data.user.id}`)
      }
      
    } catch (err) {
      console.error(`❌ Error creating ${userData.email}:`, err.message)
    }
    
    // Phase A: sync the DB role for this demo account (ADMIN for the admin
    // user, USER for the regular user).
    await ensureUserRole(userData.email, userData.user_metadata.role)

    console.log('')
  }

  console.log('🎉 Demo user seeding completed!')
  console.log('\n📋 Demo Credentials for Reviewers:')
  console.log('   Admin User: admin@gmail.com / demo123456')
  console.log('   Regular User: user@gmail.com / demo123456')
  console.log('\n🔗 Login at: http://localhost:8080/login')
}

seedDemoUsers()
  .then(() => {
    console.log('\n✅ Seeding completed successfully')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n❌ Seeding failed:', error.message)
    process.exit(1)
  })
