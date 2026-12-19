export function send(res,data,status=200,pagination) {
  return res.status(status).json({ success:true,message:'OK',data,pagination })
}
