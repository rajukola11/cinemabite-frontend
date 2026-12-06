import { useState } from 'react'
import { useI18n } from '../../lib/i18n.jsx'
import s from './manage.module.css'
import { centsToInput, ErrorNote, Field, Modal, parseEuros, Toggle } from './ui.jsx'
import { useManageApi } from './useManageApi'

const ALLERGENS = [
  'gluten', 'crustaceans', 'eggs', 'fish', 'peanuts', 'soybeans', 'milk',
  'nuts', 'celery', 'mustard', 'sesame', 'sulphites', 'lupin', 'molluscs',
] // prettier-ignore

export default function ProductEditor({ product, categoryId, categories, onClose, onSaved }) {
  const api = useManageApi()
  const { t, lang, allergen } = useI18n()
  const [form, setForm] = useState(() => ({
    category_id: product?.category_id ?? categoryId,
    name: product?.name ?? '',
    description: product?.description ?? '',
    image_url: product?.image_url ?? '',
    price: product && !product.variants.length ? centsToInput(product.price_cents, lang) : '',
    vat_rate_bp: product?.vat_rate_bp ?? 700,
    allergens: product?.allergens ?? [],
    is_available: product?.is_available ?? true,
    variants: (product?.variants ?? []).map((v) => ({
      id: v.id,
      name: v.name,
      price: centsToInput(v.price_cents, lang),
      is_available: v.is_available,
    })),
  }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setVariant = (i, patch) => set({ variants: form.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) })

  const hasVariants = form.variants.length > 0
  const priceCents = parseEuros(form.price)
  const variantPrices = form.variants.map((v) => parseEuros(v.price))
  const priceOk = hasVariants ? variantPrices.every((p) => p !== null) : priceCents !== null
  const valid = form.name.trim() && priceOk && form.variants.every((v) => v.name.trim())

  const save = async (e) => {
    e.preventDefault()
    if (!valid) return
    setSaving(true)
    setError(null)
    const body = {
      category_id: form.category_id,
      name: form.name.trim(),
      description: form.description.trim(),
      image_url: form.image_url.trim() || null,
      price_cents: hasVariants ? 0 : priceCents,
      vat_rate_bp: Number(form.vat_rate_bp),
      allergens: form.allergens,
      is_available: form.is_available,
      sort_order: product?.sort_order ?? 0,
      variants: form.variants.map((v, i) => ({
        ...(v.id ? { id: v.id } : {}),
        name: v.name.trim(),
        price_cents: variantPrices[i],
        is_available: v.is_available,
      })),
    }
    try {
      if (product) await api.put(`/products/${product.id}`, body)
      else await api.post('/products', body)
      onSaved()
    } catch (err) {
      setError(err)
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(t('mgr.confirm_delete', { name: product.name }))) return
    try {
      await api.del(`/products/${product.id}`)
      onSaved()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <Modal title={product ? t('mgr.product.edit') : t('mgr.product.new')} onClose={onClose} wide>
      <form className={s.form} onSubmit={save}>
        <div className={s.grid2}>
          <Field label={t('mgr.product.name')}>
            {(id) => <input id={id} value={form.name} maxLength={120} required onChange={(e) => set({ name: e.target.value })} autoFocus />}
          </Field>
          <Field label={t('mgr.product.category')}>
            {(id) => (
              <select id={id} value={form.category_id} onChange={(e) => set({ category_id: e.target.value })}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <Field label={t('mgr.product.description')}>
          {(id) => (
            <textarea id={id} rows={2} maxLength={500} value={form.description} onChange={(e) => set({ description: e.target.value })} />
          )}
        </Field>

        <div className={s.grid2}>
          {!hasVariants ? (
            <Field label={t('mgr.product.price')} error={form.price && priceCents === null ? t('mgr.product.bad_price') : null}>
              {(id) => (
                <input id={id} inputMode="decimal" placeholder="4,50" value={form.price} onChange={(e) => set({ price: e.target.value })} />
              )}
            </Field>
          ) : null}
          <Field label={t('mgr.product.vat')} hint={t('mgr.product.vat_hint')}>
            {(id) => (
              <select id={id} value={form.vat_rate_bp} onChange={(e) => set({ vat_rate_bp: Number(e.target.value) })}>
                <option value={700}>{t('mgr.product.vat_food')}</option>
                <option value={1900}>{t('mgr.product.vat_drink')}</option>
              </select>
            )}
          </Field>
        </div>

        <div className={s.field}>
          <label>{t('mgr.product.variants')}</label>
          <small className={s.hint}>{t('mgr.product.variants_hint')}</small>
          {form.variants.map((v, i) => (
            <div key={v.id ?? `new-${i}`} className={s.inline}>
              <input
                className={s.input}
                style={{ flex: 2 }}
                aria-label={`${t('mgr.product.variants')} ${i + 1}`}
                placeholder={t('mgr.product.variant_name')}
                value={v.name}
                maxLength={60}
                onChange={(e) => setVariant(i, { name: e.target.value })}
              />
              <input
                className={s.input}
                style={{ flex: 1 }}
                aria-label={`${t('mgr.product.price')} ${i + 1}`}
                inputMode="decimal"
                placeholder="4,50"
                value={v.price}
                onChange={(e) => setVariant(i, { price: e.target.value })}
              />
              <Toggle checked={v.is_available} onChange={(val) => setVariant(i, { is_available: val })} label={t('mgr.menu.available')} />
              <button
                type="button"
                className={s.iconBtn}
                aria-label={`${t('mgr.delete')} ${v.name}`}
                onClick={() => set({ variants: form.variants.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            </div>
          ))}
          <div>
            <button
              type="button"
              className={s.btn}
              disabled={form.variants.length >= 10}
              onClick={() => set({ variants: [...form.variants, { name: '', price: form.price, is_available: true }] })}
            >
              + {t('mgr.product.add_variant')}
            </button>
          </div>
        </div>

        <div className={s.field}>
          <label>{t('mgr.product.allergens')}</label>
          <small className={s.hint}>{t('mgr.product.allergens_hint')}</small>
          <div className={s.chips}>
            {ALLERGENS.map((a) => {
              const on = form.allergens.includes(a)
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={on}
                  className={`${s.chip} ${on ? s.chipOn : ''}`}
                  onClick={() => set({ allergens: on ? form.allergens.filter((x) => x !== a) : [...form.allergens, a] })}
                >
                  {allergen(a)}
                </button>
              )
            })}
          </div>
        </div>

        <Field label={t('mgr.product.image')}>
          {(id) => (
            <input id={id} type="url" placeholder="https://" value={form.image_url} onChange={(e) => set({ image_url: e.target.value })} />
          )}
        </Field>

        <Toggle checked={form.is_available} onChange={(val) => set({ is_available: val })} label={t('mgr.menu.available')} />

        <ErrorNote error={error} />
        <div className={s.actions}>
          {product ? (
            <button type="button" className={`${s.btn} ${s.danger}`} onClick={remove}>
              {t('mgr.delete')}
            </button>
          ) : null}
          <span className={s.spacer} />
          <button type="button" className={s.btn} onClick={onClose}>
            {t('mgr.cancel')}
          </button>
          <button type="submit" className={`${s.btn} ${s.primary}`} disabled={!valid || saving}>
            {t('mgr.save')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
