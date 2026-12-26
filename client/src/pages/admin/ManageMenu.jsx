import { useState } from 'react'
import { api } from '../../api/http.js'
import { useData } from '../../hooks/useData.js'
import { Results, Pagination, Modal, useToast } from '../../components/UI.jsx'
import { money } from '../../context/cart.js'

function Editor({ edit, categories, save, close, busy, error }) {
  const [uploading, setUploading] = useState(false)
  const [issue, setIssue] = useState('')
  const [url, setUrl] = useState(edit.item.imageUrl || '')
  async function upload(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setIssue('')
    try {
      const result = await api.post('/admin/images', file, {
        headers: { 'Content-Type': file.type },
      })
      setUrl(result.data)
    } catch (err) {
      setIssue(err.message)
    } finally {
      setUploading(false)
    }
  }
  const { path, item } = edit
  const dish = path === '/menu'
  function submit(e) {
    e.preventDefault()
    if (uploading) return
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    if (dish) {
      fields.pricePaise = Math.round(Number(fields.price) * 100)
      delete fields.price
      fields.isVeg = !!fields.isVeg
      fields.available = !!fields.available
    }
    save(
      item._id ? 'patch' : 'post',
      path + (item._id ? '/' + item._id : ''),
      fields,
    )
  }
  return (
    <Modal
      title={(item._id ? 'Edit ' : 'Add ') + (dish ? 'dish' : 'category')}
      close={close}
    >
      <form className="stack" onSubmit={submit}>
        <label>
          Name
          <input required name="name" maxLength={90} defaultValue={item.name} />
        </label>
        <label>
          Description
          <textarea
            name="description"
            maxLength={500}
            defaultValue={item.description}
          />
        </label>
        {dish && (
          <>
            <label>
              Category
              <select required name="category" defaultValue={item.category}>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Price (₹)
              <input
                name="price"
                type="number"
                min="0.01"
                max="100000"
                step="0.01"
                required
                defaultValue={item.pricePaise ? item.pricePaise / 100 : ''}
              />
            </label>
            <label>
              Upload image (up to 4 MB)
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={upload}
                disabled={uploading}
              />
            </label>
            {issue && <p role="alert">{issue}</p>}
            <label>
              Image URL
              <input
                name="imageUrl"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </label>
            <label>
              <input type="checkbox" name="isVeg" defaultChecked={item.isVeg} />{' '}
              Vegetarian
            </label>
            <label>
              <input
                type="checkbox"
                name="available"
                defaultChecked={item.available ?? true}
              />{' '}
              Available
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy || uploading}>Save</button>
      </form>
    </Modal>
  )
}
export function ManageMenu() {
  const [page, setPage] = useState(1)
  const categories = useData('/categories')
  const dishes = useData('/menu?page=' + page)
  const [edit, setEdit] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()
  function open(path, item = {}) {
    setError('')
    setEdit({ path, item })
  }
  async function save(method, url, data) {
    setBusy(true)
    try {
      await api.request({ method, url, data })
      setEdit(null)
      toast('Menu updated')
      categories.reload()
      if (
        method === 'delete' &&
        url.startsWith('/menu/') &&
        dishes.data?.length === 1 &&
        page > 1
      )
        setPage(page - 1)
      else dishes.reload()
    } catch (err) {
      if (edit) setError(err.message)
      else toast(err.message)
    } finally {
      setBusy(false)
    }
  }
  function actions(path, item) {
    return (
      <div className="chips">
        <button
          disabled={busy || (path === '/menu' && !categories.data?.length)}
          className="quiet"
          onClick={() => open(path, item)}
        >
          Edit
        </button>
        <button
          disabled={busy}
          className="quiet"
          onClick={() => {
            if (window.confirm('Delete ' + item.name + '?'))
              save('delete', path + '/' + item._id)
          }}
        >
          Delete
        </button>
      </div>
    )
  }
  return (
    <div className="stack">
      <h1>Manage menu</h1>
      <section className="panel stack">
        <div className="row">
          <h2>Categories</h2>
          <button onClick={() => open('/categories')}>Add category</button>
        </div>
        <Results query={categories} empty="Create a category first.">
          {(list) =>
            list.map((c) => (
              <div key={c._id} className="row">
                {c.name}
                {actions('/categories', c)}
              </div>
            ))
          }
        </Results>
      </section>
      <div className="row">
        <h2>Dishes</h2>
        <button
          disabled={!categories.data?.length}
          onClick={() => open('/menu')}
        >
          Add dish
        </button>
      </div>
      <Results query={dishes} empty="No dishes yet.">
        {(list) =>
          list.map((item) => (
            <div className="row panel" key={item._id}>
              <strong>
                {item.name} · {money(item.pricePaise)}
              </strong>
              <button
                disabled={busy}
                onClick={() =>
                  save('patch', '/menu/' + item._id, {
                    available: !item.available,
                  })
                }
              >
                {item.available ? 'Mark sold out' : 'Make available'}
              </button>
              {actions('/menu', item)}
            </div>
          ))
        }
      </Results>
      <Pagination query={dishes} page={page} setPage={setPage} />
      {edit && (
        <Editor
          edit={edit}
          categories={categories.data || []}
          save={save}
          close={() => {
            if (!busy) setEdit(null)
          }}
          busy={busy}
          error={error}
        />
      )}
    </div>
  )
}
