import { useState } from 'react'
import { formatMoney } from '../../lib/format'
import { useI18n } from '../../lib/i18n.jsx'
import s from './manage.module.css'
import ProductEditor from './ProductEditor.jsx'
import { ErrorNote, Toggle } from './ui.jsx'
import { useLoad, useManageApi } from './useManageApi'

export default function MenuPage() {
  const api = useManageApi()
  const { t, lang } = useI18n()
  const { data: menu, error, reload } = useLoad(() => api.get('/menu'), [api])
  const [editing, setEditing] = useState(null) // {product?, categoryId}
  const [newCategory, setNewCategory] = useState('')
  const [actionError, setActionError] = useState(null)

  if (!menu) return error ? <ErrorNote error={error} /> : <p className="muted">{t('mgr.loading')}</p>

  const money = (c) => formatMoney(c, menu.currency, lang)

  const run = async (fn) => {
    setActionError(null)
    try {
      await fn()
      await reload()
    } catch (err) {
      setActionError(err)
    }
  }

  const addCategory = (e) => {
    e.preventDefault()
    if (!newCategory.trim()) return
    run(async () => {
      await api.post('/categories', { name: newCategory.trim() })
      setNewCategory('')
    })
  }

  const move = (index, dir) => {
    const other = index + dir
    if (other < 0 || other >= menu.categories.length) return
    const cats = [...menu.categories]
    ;[cats[index], cats[other]] = [cats[other], cats[index]]
    // Number them 0, 1, 2… in the new order; only changed ones are saved.
    run(() =>
      Promise.all(cats.map((c, i) => (c.sort_order !== i ? api.patch(`/categories/${c.id}`, { sort_order: i }) : null))),
    )
  }

  const rename = (cat) => {
    const name = window.prompt(t('mgr.menu.category_name'), cat.name)
    if (name && name.trim() && name.trim() !== cat.name) run(() => api.patch(`/categories/${cat.id}`, { name: name.trim() }))
  }

  const removeCategory = (cat) => {
    if (window.confirm(t('mgr.confirm_delete', { name: cat.name }))) run(() => api.del(`/categories/${cat.id}`))
  }

  const setAvailable = (product, value) =>
    run(() => api.patch(`/products/${product.id}/availability`, { is_available: value }))

  const setVariantAvailable = (variant, value) =>
    run(() => api.patch(`/variants/${variant.id}/availability`, { is_available: value }))

  return (
    <>
      <div className={s.titleRow}>
        <h1>{t('mgr.menu.title')}</h1>
        <form className={s.inline} onSubmit={addCategory}>
          <input
            className={s.input}
            style={{ width: 220 }}
            placeholder={t('mgr.menu.category_name')}
            aria-label={t('mgr.menu.category_name')}
            value={newCategory}
            maxLength={80}
            onChange={(e) => setNewCategory(e.target.value)}
          />
          <button type="submit" className={`${s.btn} ${s.primary}`} disabled={!newCategory.trim()}>
            {t('mgr.menu.add_category')}
          </button>
        </form>
      </div>
      <p className={s.lead}>{t('mgr.menu.lead')}</p>
      <ErrorNote error={actionError} />

      {menu.categories.map((cat, index) => (
        <section key={cat.id} className={`${s.section} ${cat.is_active ? '' : s.hidden}`} aria-label={cat.name}>
          <div className={s.sectionHead}>
            <h2>
              {cat.name} {!cat.is_active ? <span className={s.badge}>{t('mgr.menu.hidden')}</span> : null}
            </h2>
            <button type="button" className={s.iconBtn} aria-label={t('mgr.menu.up')} disabled={index === 0} onClick={() => move(index, -1)}>
              ↑
            </button>
            <button
              type="button"
              className={s.iconBtn}
              aria-label={t('mgr.menu.down')}
              disabled={index === menu.categories.length - 1}
              onClick={() => move(index, 1)}
            >
              ↓
            </button>
            <button type="button" className={s.btn} onClick={() => rename(cat)}>
              {t('mgr.menu.rename')}
            </button>
            <button type="button" className={s.btn} onClick={() => run(() => api.patch(`/categories/${cat.id}`, { is_active: !cat.is_active }))}>
              {cat.is_active ? t('mgr.menu.hide') : t('mgr.menu.show')}
            </button>
            {cat.products.length === 0 ? (
              <button type="button" className={`${s.btn} ${s.danger}`} onClick={() => removeCategory(cat)}>
                {t('mgr.delete')}
              </button>
            ) : null}
            <button type="button" className={`${s.btn} ${s.primary}`} onClick={() => setEditing({ categoryId: cat.id })}>
              {t('mgr.menu.add_product')}
            </button>
          </div>

          {cat.products.length === 0 ? <p className="muted">{t('mgr.menu.empty_category')}</p> : null}
          <ul className={s.rows}>
            {cat.products.map((p) => (
              <li key={p.id} className={s.row}>
                <div className={s.rowMain}>
                  <p className={s.rowTitle}>
                    {p.name} {!p.is_available ? <span className={`${s.badge} ${s.badgeBad}`}>{t('mgr.menu.sold_out')}</span> : null}
                  </p>
                  <p className={s.rowSub}>
                    {p.variants.length ? t('mgr.menu.from', { price: money(p.price_cents) }) : money(p.price_cents)} ·{' '}
                    {t('mgr.menu.vat', { rate: p.vat_rate_bp / 100 })}
                    {p.allergens.length ? ` · ${p.allergens.length} ${t('mgr.product.allergens')}` : ''}
                  </p>
                  {p.variants.length ? (
                    <div className={s.chips} style={{ marginTop: 6 }}>
                      {p.variants.map((v) => (
                        <Toggle
                          key={v.id}
                          checked={v.is_available}
                          onChange={(val) => setVariantAvailable(v, val)}
                          label={`${v.name} ${money(v.price_cents)}`}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
                <Toggle checked={p.is_available} onChange={(val) => setAvailable(p, val)} label={t('mgr.menu.available')} />
                <button type="button" className={s.btn} onClick={() => setEditing({ product: p, categoryId: cat.id })}>
                  {t('mgr.edit')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {editing ? (
        <ProductEditor
          product={editing.product}
          categoryId={editing.categoryId}
          categories={menu.categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      ) : null}
    </>
  )
}
