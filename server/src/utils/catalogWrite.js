// Serialize dependent catalog writes in this single-process restaurant API.
let pending = Promise.resolve()
export function catalogWrite(handler) {
  return (req,res) => {
    const result = pending.then(()=>handler(req,res))
    pending = result.catch(()=>undefined)
    return result
  }
}
