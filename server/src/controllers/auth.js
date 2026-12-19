import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { send } from '../utils/respond.js'

const cookie = {httpOnly:true,sameSite:'lax',secure:env.NODE_ENV==='production',path:'/'}
const profile = ({id,email,name,role}) => ({id,email,name,role})
function session(res,user,status) {
  const token = jwt.sign({sub:user.id},env.JWT_SECRET,{expiresIn:'2h'})
  res.cookie('session',token,{...cookie,maxAge:7200000})
  return send(res,profile(user),status)
}
export async function register(req,res) {
  const {name,email,password} = req.input
  const user = await User.create({name,email,passwordHash:await bcrypt.hash(password,12)})
  return session(res,user,201)
}
export async function login(req,res) {
  const {email,password} = req.input
  const user = await User.findOne({email}).select('+passwordHash')
  if (!user || !(await bcrypt.compare(password,user.passwordHash)))
    throw new ApiError(401,'Invalid email or password')
  return session(res,user,200)
}
export const me = (req,res) => send(res,profile(req.user))
export function logout(req,res) {
  res.clearCookie('session',cookie)
  return send(res,null)
}
