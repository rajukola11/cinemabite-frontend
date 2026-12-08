import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { KEYS, load, save } from './storage'

const STRINGS = {
  de: {
    'common.loading': 'Wird geladen…',
    'common.retry': 'Erneut versuchen',
    'common.back': 'Zurück',
    'common.screen_seat': '{screen} · Platz {seat}',
    'common.network_error': 'Keine Verbindung. Bitte prüfe dein Internet.',
    'common.generic_error': 'Etwas ist schiefgelaufen. Bitte versuche es erneut.',

    'landing.title': 'Snacks direkt an deinen Platz',
    'landing.checking': 'Dein Platz wird erkannt…',
    'landing.invalid_title': 'QR-Code ungültig',
    'landing.invalid_body': 'Dieser Code funktioniert nicht. Bitte wende dich an das Kinopersonal.',
    'landing.no_session_title': 'Bitte QR-Code scannen',
    'landing.no_session_body': 'Scanne den QR-Code an deinem Sitz, um zu bestellen.',

    'closed.no_showtime': 'Gerade läuft hier keine Vorstellung.',
    'closed.not_open_yet': 'Bestellungen sind ab {time} Uhr möglich.',
    'closed.closed_for_showtime': 'Für diese Vorstellung sind keine Bestellungen mehr möglich.',
    'closed.ordering_disabled': 'Die Küche ist gerade geschlossen.',
    'closed.ordering_paused': 'Bestellungen sind kurz pausiert. Versuch es gleich noch einmal.',

    'menu.sold_out': 'Ausverkauft',
    'menu.from': 'ab {price}',
    'menu.add': 'Hinzufügen',
    'menu.choose': 'Auswählen',
    'menu.allergens': 'Allergene: {list}',
    'menu.view_cart': 'Warenkorb',
    'menu.items': '{n} Artikel',
    'menu.empty': 'Die Speisekarte ist gerade leer.',

    'sheet.choose_option': 'Größe wählen',
    'sheet.quantity': 'Menge',
    'sheet.add': 'Hinzufügen · {price}',
    'sheet.close': 'Schließen',

    'checkout.title': 'Deine Bestellung',
    'checkout.empty': 'Dein Warenkorb ist leer.',
    'checkout.to_menu': 'Zur Speisekarte',
    'checkout.remove': 'Entfernen',
    'checkout.delivery': 'Lieferung',
    'checkout.mode.seat': 'Wir bringen es an Platz {seat}.',
    'checkout.mode.aisle': 'Wir übergeben es dir am Gang deiner Reihe.',
    'checkout.mode.pickup': 'Bitte hol deine Bestellung an der Theke ab.',
    'checkout.tip': 'Trinkgeld fürs Team',
    'checkout.no_tip': 'Kein',
    'checkout.notes': 'Hinweis (optional)',
    'checkout.notes_placeholder': 'z. B. ohne Eis',
    'checkout.subtotal': 'Zwischensumme',
    'checkout.total': 'Gesamt',
    'checkout.vat_included': 'inkl. MwSt.',
    'checkout.pay': 'Bezahlen · {price}',
    'checkout.paying': 'Wird gesendet…',
    'checkout.unavailable': '{name} ist ausverkauft und wurde nicht bestellt. Bitte entferne es.',
    'checkout.changed': 'Ein Artikel ist nicht mehr verfügbar. Bitte prüfe deinen Warenkorb.',
    'checkout.session_ended': 'Deine Sitzung ist abgelaufen. Bitte scanne den QR-Code erneut.',

    'status.title': 'Bestellung {code}',
    'status.show_code': 'Zeig diesen Code bei der Übergabe.',
    'status.pending_payment': 'Warte auf Zahlung',
    'status.payment_failed': 'Zahlung fehlgeschlagen',
    'status.paid': 'Bestellung eingegangen',
    'status.preparing': 'Wird zubereitet',
    'status.ready': 'Fertig',
    'status.ready.pickup': 'Abholbereit an der Theke',
    'status.delivering': 'Unterwegs zu dir',
    'status.delivered': 'Geliefert',
    'status.delivered.pickup': 'Abgeholt',
    'status.cancelled': 'Storniert',
    'status.cancelled_body': 'Diese Bestellung wurde storniert. Bei Fragen wende dich bitte an das Personal.',
    'status.payment_failed_body': 'Die Zahlung hat nicht geklappt. Es wurde nichts abgebucht.',
    'status.enjoy': 'Guten Appetit und viel Spaß beim Film!',
    'status.items': 'Artikel',
    'status.help': 'Problem mit der Bestellung?',
    'status.new_order': 'Noch etwas bestellen',
    'status.not_found': 'Bestellung nicht gefunden.',
    'status.dev_pay': 'Zahlung simulieren (Dev)',
    'status.live': 'Live',
    'status.reconnecting': 'Verbindung wird wiederhergestellt…',

    'pay.title': 'Bezahlen',
    'pay.total': 'Zu zahlen',
    'pay.button': 'Jetzt bezahlen · {price}',
    'pay.processing': 'Zahlung läuft…',
    'pay.load_error': 'Die Zahlung konnte nicht geladen werden. Bitte prüfe deine Verbindung.',
    'pay.secure': 'Sichere Zahlung über Stripe. Wir speichern keine Kartendaten.',
    'status.confirming': 'Zahlung wird bestätigt…',
    'status.unpaid': 'Deine Bestellung ist noch nicht bezahlt.',
    'status.pay_now': 'Jetzt bezahlen',
    'status.try_again': 'Erneut bezahlen',
    'status.refund.pending': 'Deine Zahlung von {price} wird erstattet. Das kann einige Tage dauern.',
    'status.refund.succeeded': 'Deine Zahlung von {price} wurde erstattet.',
    'status.refund.failed': 'Bitte sprich das Personal wegen der Erstattung an.',

    'help.title': 'Hilfe',
    'help.what': 'Was ist passiert?',
    'help.kind.not_delivered': 'Bestellung nicht angekommen',
    'help.kind.missing_item': 'Artikel fehlt',
    'help.kind.wrong_item': 'Falscher Artikel',
    'help.kind.payment_issue': 'Problem mit der Zahlung',
    'help.kind.other': 'Etwas anderes',
    'help.describe': 'Beschreibung (optional)',
    'help.submit': 'Senden',
    'help.sent_title': 'Danke, wir kümmern uns',
    'help.sent_body': 'Jemand vom Team kommt zu dir an Platz {seat}.',
    'help.too_many': 'Wir haben deine Meldung schon. Jemand vom Team kommt zu dir.',
    'help.back_to_order': 'Zurück zur Bestellung',
  },
  en: {
    'common.loading': 'Loading…',
    'common.retry': 'Try again',
    'common.back': 'Back',
    'common.screen_seat': '{screen} · Seat {seat}',
    'common.network_error': 'No connection. Please check your internet.',
    'common.generic_error': 'Something went wrong. Please try again.',

    'landing.title': 'Snacks delivered to your seat',
    'landing.checking': 'Finding your seat…',
    'landing.invalid_title': 'Invalid QR code',
    'landing.invalid_body': 'This code doesn’t work. Please ask a member of staff.',
    'landing.no_session_title': 'Please scan the QR code',
    'landing.no_session_body': 'Scan the QR code on your seat to order.',

    'closed.no_showtime': 'There’s no screening here right now.',
    'closed.not_open_yet': 'Ordering opens at {time}.',
    'closed.closed_for_showtime': 'Ordering has closed for this screening.',
    'closed.ordering_disabled': 'The kitchen is closed right now.',
    'closed.ordering_paused': 'Ordering is briefly paused. Please try again in a moment.',

    'menu.sold_out': 'Sold out',
    'menu.from': 'from {price}',
    'menu.add': 'Add',
    'menu.choose': 'Choose',
    'menu.allergens': 'Allergens: {list}',
    'menu.view_cart': 'Cart',
    'menu.items': '{n} items',
    'menu.empty': 'The menu is empty right now.',

    'sheet.choose_option': 'Choose a size',
    'sheet.quantity': 'Quantity',
    'sheet.add': 'Add · {price}',
    'sheet.close': 'Close',

    'checkout.title': 'Your order',
    'checkout.empty': 'Your cart is empty.',
    'checkout.to_menu': 'Back to menu',
    'checkout.remove': 'Remove',
    'checkout.delivery': 'Delivery',
    'checkout.mode.seat': 'We’ll bring it to seat {seat}.',
    'checkout.mode.aisle': 'We’ll hand it to you at the end of your row.',
    'checkout.mode.pickup': 'Please collect your order at the counter.',
    'checkout.tip': 'Tip for the team',
    'checkout.no_tip': 'None',
    'checkout.notes': 'Note (optional)',
    'checkout.notes_placeholder': 'e.g. no ice',
    'checkout.subtotal': 'Subtotal',
    'checkout.total': 'Total',
    'checkout.vat_included': 'incl. VAT',
    'checkout.pay': 'Pay · {price}',
    'checkout.paying': 'Sending…',
    'checkout.unavailable': '{name} is sold out and wasn’t ordered. Please remove it.',
    'checkout.changed': 'An item is no longer available. Please check your cart.',
    'checkout.session_ended': 'Your session has ended. Please scan the QR code again.',

    'status.title': 'Order {code}',
    'status.show_code': 'Show this code when your order arrives.',
    'status.pending_payment': 'Waiting for payment',
    'status.payment_failed': 'Payment failed',
    'status.paid': 'Order received',
    'status.preparing': 'Being prepared',
    'status.ready': 'Ready',
    'status.ready.pickup': 'Ready at the counter',
    'status.delivering': 'On its way',
    'status.delivered': 'Delivered',
    'status.delivered.pickup': 'Collected',
    'status.cancelled': 'Cancelled',
    'status.cancelled_body': 'This order was cancelled. Please ask a member of staff if you have questions.',
    'status.payment_failed_body': 'The payment didn’t go through. You haven’t been charged.',
    'status.enjoy': 'Enjoy your snacks and the film!',
    'status.items': 'Items',
    'status.help': 'Problem with your order?',
    'status.new_order': 'Order something else',
    'status.not_found': 'Order not found.',
    'status.dev_pay': 'Simulate payment (dev)',
    'status.live': 'Live',
    'status.reconnecting': 'Reconnecting…',

    'pay.title': 'Payment',
    'pay.total': 'To pay',
    'pay.button': 'Pay now · {price}',
    'pay.processing': 'Processing…',
    'pay.load_error': 'Payment couldn’t be loaded. Please check your connection.',
    'pay.secure': 'Secure payment via Stripe. We never store card details.',
    'status.confirming': 'Confirming your payment…',
    'status.unpaid': 'Your order isn’t paid yet.',
    'status.pay_now': 'Pay now',
    'status.try_again': 'Try again',
    'status.refund.pending': 'Your payment of {price} is being refunded. This can take a few days.',
    'status.refund.succeeded': 'Your payment of {price} has been refunded.',
    'status.refund.failed': 'Please ask a member of staff about your refund.',

    'help.title': 'Help',
    'help.what': 'What happened?',
    'help.kind.not_delivered': 'My order didn’t arrive',
    'help.kind.missing_item': 'An item is missing',
    'help.kind.wrong_item': 'Wrong item',
    'help.kind.payment_issue': 'Payment problem',
    'help.kind.other': 'Something else',
    'help.describe': 'Details (optional)',
    'help.submit': 'Send',
    'help.sent_title': 'Thanks, we’re on it',
    'help.sent_body': 'A member of staff will come to seat {seat}.',
    'help.too_many': 'We already have your report. A member of staff will come to you.',
    'help.back_to_order': 'Back to order',
  },
}

const ALLERGENS = {
  de: {
    gluten: 'Gluten', crustaceans: 'Krebstiere', eggs: 'Eier', fish: 'Fisch', peanuts: 'Erdnüsse',
    soybeans: 'Soja', milk: 'Milch', nuts: 'Schalenfrüchte', celery: 'Sellerie', mustard: 'Senf',
    sesame: 'Sesam', sulphites: 'Sulfite', lupin: 'Lupinen', molluscs: 'Weichtiere',
  },
  en: {
    gluten: 'Gluten', crustaceans: 'Crustaceans', eggs: 'Eggs', fish: 'Fish', peanuts: 'Peanuts',
    soybeans: 'Soy', milk: 'Milk', nuts: 'Tree nuts', celery: 'Celery', mustard: 'Mustard',
    sesame: 'Sesame', sulphites: 'Sulphites', lupin: 'Lupin', molluscs: 'Molluscs',
  },
}

/** Lazy-loaded areas (the staff board) add their strings here when they load. */
export function registerStrings(extra) {
  for (const lang of Object.keys(extra)) Object.assign(STRINGS[lang], extra[lang])
}

const I18nContext = createContext(null)

function initialLang() {
  const stored = load(KEYS.lang)
  if (stored === 'de' || stored === 'en') return stored
  return navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en'
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang
    save(KEYS.lang, lang)
  }, [lang])

  const t = useCallback(
    (key, vars) => {
      let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v)
      return s
    },
    [lang],
  )

  const allergen = useCallback((code) => ALLERGENS[lang][code] ?? code, [lang])

  const value = useMemo(() => ({ lang, setLang, t, allergen }), [lang, t, allergen])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}
