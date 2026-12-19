import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { z } from 'zod'
import { connectDB } from '../config/db.js'
import { User } from '../models/User.js'
import { Category } from '../models/Category.js'
import { MenuItem } from '../models/MenuItem.js'

const menu = {
  Starters:[['Paneer tikka',220,true],['Chicken tikka',260,false],['Corn chaat',120,true],['Fish fry',290,false]],
  Mains:[['Dal makhani',180,true],['Palak paneer',250,true],['Chicken biryani',310,false],['Egg curry',175,false]],
  Sides:[['Butter naan',60,true],['Jeera rice',140,true],['Cucumber raita',85,true],['Masala papad',70,true]]
}
try {
  const email = z.string().email().parse(process.env.ADMIN_EMAIL).toLowerCase()
  const password = z.string().min(12).refine(s=>Buffer.byteLength(s)<=72).parse(process.env.ADMIN_PASSWORD)
  await connectDB()
  const existing = await User.findOne({email})
  if (existing && existing.role !== 'admin') throw new Error('Admin email already used')
  if (!existing) await User.create({name:'Restaurant admin',email,role:'admin',passwordHash:await bcrypt.hash(password,12)})
  for (const [name,items] of Object.entries(menu)) {
    const category = await Category.findOne({normalizedName:name.toLowerCase()}) || await Category.create({name})
    for (const [title,price,isVeg] of items) {
      await MenuItem.updateOne({category:category._id,name:title},
        {$setOnInsert:{pricePaise:price*100,isVeg}}, {upsert:true,runValidators:true})
    }
  }
  console.log('Admin and sample menu ready')
} catch {
  console.error('Seed failed. Check database, admin email and password settings.')
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
