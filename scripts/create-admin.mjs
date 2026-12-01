// Create or update a single admin account without touching any other data.
// Usage: ADMIN_USERNAME=you@example.com ADMIN_PASSWORD='secret' node scripts/create-admin.mjs
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const username = process.env.ADMIN_USERNAME?.trim()
const password = process.env.ADMIN_PASSWORD

if (!username || !password) {
  console.error('ADMIN_USERNAME and ADMIN_PASSWORD must be set')
  process.exit(1)
}

const prisma = new PrismaClient()
try {
  const hashed = await bcrypt.hash(password, 10)
  const admin = await prisma.admin.upsert({
    where: { username },
    update: { password: hashed },
    create: { username, password: hashed }
  })
  console.log(`Admin "${admin.username}" is ready (id ${admin.id})`)
} finally {
  await prisma.$disconnect()
}
