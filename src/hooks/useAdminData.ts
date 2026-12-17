import { useMemo, useState } from 'react';
import type React from 'react';
import { doc, runTransaction, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { AdminStats, Order, OrderItem, Product } from '../types';

/** Campi di un ordine che l'admin può modificare. */
export interface OrderEdit {
  customer: Order['customer'];
  items: OrderItem[];
}

/** Errore con messaggio da mostrare all'admin. */
export class OrderEditError extends Error {}

/** Filtri, statistiche e azioni del pannello admin (ordini e scorte). */
export function useAdminData(
  orders: Order[],
  allProducts: Product[],
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>,
  setAllProducts: React.Dispatch<React.SetStateAction<Product[]>>,
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>,
) {
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const handleUpdateOrderStatus = async (orderToUpdate: Order, newStatus: string) => {
    if (db && orderToUpdate.id) {
      const orderDoc = doc(db, 'orders', orderToUpdate.id);
      await updateDoc(orderDoc, { status: newStatus });
    } else {
      setOrders(prev => prev.map(o => o.orderCode === orderToUpdate.orderCode ? { ...o, status: newStatus } : o));
    }
  };

  /**
   * Elimina definitivamente un ordine. Con `restoreStock` rimette in magazzino
   * i pezzi dell'ordine (tutto in un'unica transazione: o tutto o niente).
   */
  const handleDeleteOrder = async (order: Order, restoreStock: boolean) => {
    if (db && order.id) {
      await runTransaction(db, async (tx) => {
        const orderRef = doc(db, 'orders', order.id!);
        if (restoreStock) {
          // Quantità da rimettere per prodotto e taglia
          const back: Record<string, Record<string, number>> = {};
          order.items.forEach(it => {
            back[it.productId] = back[it.productId] || {};
            back[it.productId][it.size] = (back[it.productId][it.size] || 0) + it.quantity;
          });
          const ids = Object.keys(back);
          const refs = ids.map(id => doc(db, 'products', id));
          const snaps = await Promise.all(refs.map(r => tx.get(r)));
          snaps.forEach((snap, i) => {
            if (!snap.exists()) return; // prodotto eliminato nel frattempo: niente da rimettere
            const stock = { ...((snap.data() as Product).stock || {}) };
            for (const [size, qty] of Object.entries(back[ids[i]])) {
              stock[size] = (stock[size] || 0) + qty;
            }
            tx.update(refs[i], { stock });
          });
        }
        tx.delete(orderRef);
      });
    }
    // Toglie subito l'ordine dalla lista (l'aggiornamento da Firebase può arrivare qualche secondo dopo)
    setOrders(prev => prev.filter(o => (order.id ? o.id !== order.id : o.orderCode !== order.orderCode)));
  };

  /**
   * Modifica dati del cliente e capi di un ordine. Con `updateStock` la differenza di pezzi
   * viene tolta/rimessa in magazzino (ordine e scorte insieme: o tutto o niente).
   */
  const handleEditOrder = async (order: Order, changes: OrderEdit, updateStock: boolean) => {
    const totalAmount = Math.round(changes.items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
    const updated = { customer: changes.customer, items: changes.items, totalAmount };

    // Differenza di pezzi per prodotto e taglia (positivo = servono più pezzi dal magazzino)
    const diff: Record<string, Record<string, number>> = {};
    const add = (items: OrderItem[], sign: number) => items.forEach(it => {
      diff[it.productId] = diff[it.productId] || {};
      diff[it.productId][it.size] = (diff[it.productId][it.size] || 0) + sign * it.quantity;
    });
    add(changes.items, 1);
    add(order.items, -1);
    // Solo i prodotti con almeno una taglia cambiata
    const touched = updateStock
      ? Object.keys(diff).filter(id => Object.values(diff[id]).some(n => n !== 0))
      : [];

    /** Applica la differenza alle scorte di un prodotto; errore se non bastano i pezzi. */
    const applyDiff = (p: Product): Record<string, number> => {
      const stock = { ...(p.stock || {}) };
      for (const [size, n] of Object.entries(diff[p.id])) {
        if (n === 0) continue;
        const left = (stock[size] || 0) - n;
        if (left < 0) {
          throw new OrderEditError(`${p.name} taglia ${size}: in magazzino ne restano solo ${stock[size] || 0}.`);
        }
        stock[size] = left;
      }
      return stock;
    };

    if (db && order.id) {
      await runTransaction(db, async (tx) => {
        const refs = touched.map(id => doc(db, 'products', id));
        const snaps = await Promise.all(refs.map(r => tx.get(r)));
        const newStocks = snaps.map((snap, i) => {
          if (!snap.exists()) {
            // Prodotto eliminato: si può togliere dall'ordine, ma non aggiungerne pezzi
            if (Object.values(diff[touched[i]]).some(n => n > 0)) {
              throw new OrderEditError('Uno dei prodotti scelti non esiste più nel catalogo.');
            }
            return null;
          }
          return applyDiff({ ...(snap.data() as Product), id: touched[i] });
        });
        newStocks.forEach((stock, i) => { if (stock) tx.update(refs[i], { stock }); });
        tx.update(doc(db, 'orders', order.id!), updated);
      });
    } else {
      // Modalità demo/offline: solo in memoria
      const patched = allProducts.map(p => (touched.includes(p.id) ? { ...p, stock: applyDiff(p) } : p));
      setAllProducts(patched);
      setProducts(prev => prev.map(p => patched.find(x => x.id === p.id) ?? p));
    }
    // Aggiornamento immediato a schermo (poi arriva la conferma da Firestore)
    setOrders(prev => prev.map(o => (order.id ? o.id === order.id : o.orderCode === order.orderCode) ? { ...o, ...updated } : o));
  };

  const handleUpdateStock = async (productId: string, size: string, newQty: number | string) => {
    const qty = Math.max(0, parseInt(String(newQty)) || 0);
    // Cerca in tutto il catalogo, così funziona anche per i prodotti nascosti
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;
    const newStock = { ...product.stock, [size]: qty };

    if (db) {
      updateDoc(doc(db, 'products', productId), { stock: newStock }).catch(e => console.warn(e));
    }
    // Aggiornamento immediato a schermo (poi arriva la conferma da Firestore)
    const patch = (list: Product[]) => list.map(p => p.id === productId ? { ...p, stock: newStock } : p);
    setAllProducts(patch);
    setProducts(patch);
  };

  // Admin Analytics Computation
  const adminStats: AdminStats = useMemo(() => {
    const totalOrdersCount = orders.length;
    // "Incassato da preparare": i soldi sono già stati presi, la felpa va ancora preparata
    const collectedCash = orders
      .filter(o => o.status === 'Consegnato e Incassato' || o.status === 'Incassato da preparare')
      .reduce((acc, o) => acc + o.totalAmount, 0);
    const pendingCash = orders
      .filter(o => o.status === 'In attesa' || o.status === 'Pronto per consegna')
      .reduce((acc, o) => acc + o.totalAmount, 0);
    const totalHoodiesSold = orders
      .filter(o => o.status !== 'Annullato')
      .reduce((acc, o) => acc + o.items.reduce((sum, item) => sum + item.quantity, 0), 0);

    return { totalOrdersCount, collectedCash, pendingCash, totalHoodiesSold };
  }, [orders]);

  // Filtered Orders for Admin View
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      if (roleFilter !== 'all' && order.customer.role !== roleFilter) return false;
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const fullName = `${order.customer.firstName} ${order.customer.lastName}`.toLowerCase();
        const location = (order.customer.location || '').toLowerCase();
        const code = (order.orderCode || '').toLowerCase();
        const contact = `${order.customer.email || ''} ${order.customer.phone || ''}`.toLowerCase();
        return fullName.includes(query) || location.includes(query) || code.includes(query) || contact.includes(query);
      }
      return true;
    });
  }, [orders, roleFilter, statusFilter, searchQuery]);

  return {
    roleFilter, setRoleFilter,
    statusFilter, setStatusFilter,
    searchQuery, setSearchQuery,
    adminStats,
    filteredOrders,
    handleUpdateOrderStatus,
    handleDeleteOrder,
    handleEditOrder,
    handleUpdateStock,
  };
}
