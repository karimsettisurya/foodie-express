import { useState } from 'react'
import { useData } from '../hooks/useData.js'
import { MenuCard } from '../components/MenuCard.jsx'
import { Results, Pagination } from '../components/UI.jsx'
export function Menu() {
  const [filters, set] = useState({})
  const [page, setPage] = useState(1)
  const categories = useData('/categories')
  const menu = useData('/menu?' + new URLSearchParams({ ...filters, page }))
  function filter(key, value) {
    const next = { ...filters }
    if (value) next[key] = value
    else delete next[key]
    set(next)
    setPage(1)
  }
  return (
    <>
      <section className="hero">
        <small>FROM OUR KITCHEN · DELIVERY ₹40</small>
        <h1>What’s for dinner?</h1>
        <p>
          Pick your favourites, then follow your order from stove to doorstep.
        </p>
      </section>
      <div className="filters">
        <input
          type="search"
          aria-label="Search menu"
          placeholder="Search dishes…"
          maxLength={80}
          onChange={(e) => filter('q', e.target.value)}
        />
        <select
          aria-label="Diet"
          onChange={(e) => filter('isVeg', e.target.value)}
        >
          <option value="">All diets</option>
          <option value="true">Veg</option>
          <option value="false">Non-veg</option>
        </select>
        <select
          aria-label="Sort"
          onChange={(e) => filter('sort', e.target.value)}
        >
          <option value="">Name A–Z</option>
          <option value="price_asc">Price low to high</option>
          <option value="price_desc">Price high to low</option>
        </select>
      </div>
      <div className="chips">
        <button
          aria-pressed={!filters.category}
          className={filters.category ? 'quiet' : ''}
          onClick={() => filter('category', '')}
        >
          All dishes
        </button>
        <Results query={categories} empty="No categories">
          {(list) =>
            list.map((c) => (
              <button
                key={c._id}
                aria-pressed={filters.category === c._id}
                className={filters.category === c._id ? '' : 'quiet'}
                onClick={() => filter('category', c._id)}
              >
                {c.name}
              </button>
            ))
          }
        </Results>
      </div>
      <Results
        query={menu}
        empty="No dishes match. Try another search or category."
      >
        {(list) => (
          <div className="grid">
            {list.map((item) => (
              <MenuCard key={item._id} item={item} />
            ))}
          </div>
        )}
      </Results>
      <Pagination query={menu} page={page} setPage={setPage} />
    </>
  )
}
