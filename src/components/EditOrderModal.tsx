import { useEffect, useState } from 'react';
import type React from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { ALL_SIZES, formatPrice, isProductActive, itemDisplayName } from '../constants';
import { OrderEditError } from '../hooks/useAdminData';
import StyleTag from './StyleTag';
import type { OrderEdit } from '../hooks/useAdminData';
import type { Order, OrderItem, Product, Role } from '../types';

interface EditOrderModalProps {
  order: Order;
  allProducts: Product[];
  onSave: (order: Order, changes: OrderEdit, updateStock: boolean) => Promise<void>;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const ROLES: { value: Role; label: string; location: string }[] = [
  { value: 'studente', label: 'Studente', location: 'Classe' },
  { value: 'docente', label: 'Docente', location: 'Materia' },
  { value: 'ata', label: 'ATA', location: 'Ufficio' },
  { value: 'esterno', label: 'Esterno', location: 'Riferimento (facoltativo)' },
];

const inputClass =
  'w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-900';
const labelClass = 'block text-xs font-bold text-slate-700 mb-1';

/** Finestra per modificare cliente e capi di un ordine (solo admin completi). */
export default function EditOrderModal({ order, allProducts, onSave, onClose, onSaved }: EditOrderModalProps) {
  const [customer, setCustomer] = useState({ ...order.customer, email: order.customer.email ?? '' });
  // I capi mostrano il nome attuale del prodotto (es. dopo la rinomina G–K → A–E)
  const [items, setItems] = useState<OrderItem[]>(
    order.items.map(i => ({ ...i, productName: itemDisplayName(i, allProducts) }))
  );
  // Un ordine annullato di solito ha già i pezzi fuori dal conteggio: di default non tocca le scorte
  const [updateStock, setUpdateStock] = useState(order.status !== 'Annullato');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isSaving) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSaving, onClose]);

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const roleInfo = ROLES.find(r => r.value === customer.role) ?? ROLES[0];

  // Prodotti selezionabili: visibili prima, poi nascosti. Si aggiungono quelli dell'ordine non più in catalogo.
  const options = [...allProducts].sort((a, b) =>
    Number(isProductActive(b)) - Number(isProductActive(a)) || a.name.localeCompare(b.name));
  const missing = items.filter(i => !allProducts.some(p => p.id === i.productId));

  const setItem = (idx: number, patch: Partial<OrderItem>) =>
    setItems(prev => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  const changeProduct = (idx: number, productId: string) => {
    const p = allProducts.find(x => x.id === productId);
    if (!p) return;
    // Nuovo prodotto: prende nome e prezzo attuali
    setItem(idx, { productId: p.id, productName: p.name, price: p.price });
  };

  const addItem = () => {
    const p = options.find(isProductActive) ?? options[0];
    if (!p) return;
    setItems(prev => [...prev, { productId: p.id, productName: p.name, price: p.price, size: 'M', quantity: 1 }]);
  };

  /** Pezzi disponibili per questa riga: magazzino + quelli già presi da questo ordine. */
  const availableFor = (it: OrderItem) => {
    const p = allProducts.find(x => x.id === it.productId);
    if (!p) return null;
    const alreadyInOrder = order.items
      .filter(o => o.productId === it.productId && o.size === it.size)
      .reduce((s, o) => s + o.quantity, 0);
    return (p.stock?.[it.size] || 0) + alreadyInOrder;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!customer.firstName.trim() || !customer.lastName.trim()) return setError('Nome e cognome sono obbligatori.');
    if (items.length === 0) return setError('L\'ordine deve avere almeno un capo. Per toglierlo del tutto, eliminalo o mettilo "Annullato".');
    if (items.some(i => !(i.quantity >= 1))) return setError('Ogni capo deve avere quantità almeno 1.');

    setIsSaving(true);
    setError('');
    try {
      const email = customer.email.trim().toLowerCase();
      await onSave(order, {
        customer: {
          firstName: customer.firstName.trim(),
          lastName: customer.lastName.trim(),
          ...(email ? { email } : {}),
          phone: customer.phone.trim(),
          role: customer.role,
          location: customer.location.trim(),
          notes: customer.notes.trim(),
        },
        items: items.map(i => ({ ...i, quantity: Math.floor(i.quantity) })),
      }, updateStock);
      onSaved(`Ordine #${order.orderCode} modificato${updateStock ? ' (scorte aggiornate)' : ''}.`);
      onClose();
    } catch (err) {
      console.error('Edit order error:', err);
      setError(err instanceof OrderEditError ? err.message : 'Salvataggio non riuscito. Riprova.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-blue-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-order-title"
        className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl my-auto relative max-h-[92vh] overflow-y-auto space-y-5"
      >
        <button type="button" onClick={onClose} aria-label="Chiudi" className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1">
          <X className="w-5 h-5" />
        </button>

        <div>
          <h2 id="edit-order-title" className="text-lg font-black text-slate-900">Modifica ordine #{order.orderCode}</h2>
          <p className="text-xs text-slate-500">Stato attuale: {order.status}. Lo stato si cambia dall'elenco degli ordini.</p>
        </div>

        {/* CLIENTE */}
        <fieldset className="space-y-3">
          <legend className="text-sm font-extrabold text-blue-950 mb-2">Cliente</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="eo-first">Nome *</label>
              <input id="eo-first" className={inputClass} value={customer.firstName}
                onChange={e => setCustomer({ ...customer, firstName: e.target.value })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="eo-last">Cognome *</label>
              <input id="eo-last" className={inputClass} value={customer.lastName}
                onChange={e => setCustomer({ ...customer, lastName: e.target.value })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="eo-role">Ruolo</label>
              <select id="eo-role" className={inputClass} value={customer.role}
                onChange={e => setCustomer({ ...customer, role: e.target.value as Role })}>
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="eo-location">{roleInfo.location}</label>
              <input id="eo-location" className={inputClass} value={customer.location}
                onChange={e => setCustomer({ ...customer, location: e.target.value })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="eo-email">Email</label>
              <input id="eo-email" type="email" className={inputClass} value={customer.email}
                onChange={e => setCustomer({ ...customer, email: e.target.value })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="eo-phone">Telefono</label>
              <input id="eo-phone" inputMode="tel" className={inputClass} value={customer.phone}
                onChange={e => setCustomer({ ...customer, phone: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="eo-notes">Note</label>
            <textarea id="eo-notes" rows={2} className={inputClass} value={customer.notes}
              onChange={e => setCustomer({ ...customer, notes: e.target.value })} />
          </div>
        </fieldset>

        {/* CAPI */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-extrabold text-blue-950 mb-2">Capi ordinati</legend>
          {items.map((it, idx) => {
            const available = availableFor(it);
            const tooMany = updateStock && available !== null && it.quantity > available;
            return (
              <div key={idx} className="border border-slate-200 rounded-xl p-2.5 bg-slate-50 space-y-1.5">
                <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-end">
                  <label className="min-w-0">
                    <span className="block text-[10px] font-bold text-slate-500 uppercase">Prodotto</span>
                    <select className={inputClass} value={it.productId} onChange={e => changeProduct(idx, e.target.value)}
                      aria-label={`Prodotto riga ${idx + 1}`}>
                      {missing.filter(m => m.productId === it.productId).slice(0, 1).map(m => (
                        <option key={m.productId} value={m.productId}>{m.productName} (non più in catalogo)</option>
                      ))}
                      {options.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name}{isProductActive(p) ? '' : ` (nascosto · ${p.id})`}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="block text-[10px] font-bold text-slate-500 uppercase">Taglia</span>
                    <select className={inputClass} value={it.size} onChange={e => setItem(idx, { size: e.target.value })}
                      aria-label={`Taglia riga ${idx + 1}`}>
                      {ALL_SIZES.map(sz => <option key={sz} value={sz}>{sz}</option>)}
                    </select>
                  </label>
                  <label>
                    <span className="block text-[10px] font-bold text-slate-500 uppercase">Qtà</span>
                    <input type="number" min={1} className={`${inputClass} w-16 text-center`} value={it.quantity}
                      aria-label={`Quantità riga ${idx + 1}`}
                      onChange={e => setItem(idx, { quantity: parseInt(e.target.value) || 0 })} />
                  </label>
                  <button type="button" onClick={() => setItems(prev => prev.filter((_, i) => i !== idx))}
                    aria-label={`Togli riga ${idx + 1}`}
                    className="p-2 rounded-xl border border-red-200 bg-white text-red-600 hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px]">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StyleTag productId={it.productId} />
                    <span className={tooMany ? 'text-red-600 font-bold' : 'text-slate-500'}>
                      {available === null ? '' : `Disponibili: ${available}`}{tooMany ? ' — non bastano!' : ''}
                    </span>
                  </span>
                  <span className="text-slate-600">{formatPrice(it.price)} × {it.quantity} = <strong>{formatPrice(it.price * it.quantity)}</strong></span>
                </div>
              </div>
            );
          })}
          <button type="button" onClick={addItem}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border bg-white hover:bg-blue-50 text-blue-900 border-blue-200">
            <Plus className="w-3.5 h-3.5" /> Aggiungi capo
          </button>
        </fieldset>

        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-xs font-bold text-slate-500 uppercase">Nuovo totale</span>
          <span className="text-lg font-black text-emerald-600">
            {order.totalAmount !== total && <span className="text-sm line-through text-slate-400 mr-2">{formatPrice(order.totalAmount)}</span>}
            {formatPrice(total)}
          </span>
        </div>

        <label className="flex items-start gap-2 text-xs text-slate-700">
          <input type="checkbox" className="mt-0.5" checked={updateStock} onChange={e => setUpdateStock(e.target.checked)} />
          <span>
            <strong>Aggiorna anche le scorte</strong> — i pezzi aggiunti vengono tolti dal magazzino e quelli tolti vengono rimessi.
            {order.status === 'Annullato' && ' (Ordine annullato: di solito non serve.)'}
          </span>
        </label>

        {error && <div role="alert" className="rounded-xl p-3 text-xs font-semibold border bg-red-50 border-red-200 text-red-800">{error}</div>}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 rounded-xl border text-sm font-bold bg-white hover:bg-slate-100 text-slate-600 border-slate-200">
            Annulla
          </button>
          <button type="submit" disabled={isSaving}
            className="px-4 py-2 rounded-xl border text-sm font-bold bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 text-white border-emerald-700">
            {isSaving ? 'Salvataggio…' : 'Salva modifiche'}
          </button>
        </div>
      </form>
    </div>
  );
}
