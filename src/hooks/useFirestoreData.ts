import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { DEMO_MODE, db } from '../firebase';
import { DEMO_ORDERS, DEMO_PRODUCTS } from '../demoData';
import { INITIAL_PRODUCTS, IS_TEST_MODE, TEST_PRODUCT, TEST_PRODUCT_ID, isProductActive } from '../constants';
import type { Order, Product } from '../types';

/**
 * Sincronizza prodotti e ordini con Firestore.
 * - `products`: quelli visibili nel negozio (attivi, + prodotto test in modalità test)
 * - `allProducts`: tutto il catalogo su Firestore, per la sezione Catalogo dell'admin
 * Gli ordini (dati personali) vengono letti solo dagli admin.
 */
export function useFirestoreData(isAdmin: boolean, isFullAdmin: boolean) {
  const initial = DEMO_MODE ? DEMO_PRODUCTS : INITIAL_PRODUCTS;
  const [products, setProducts] = useState<Product[]>(() => initial.filter(isProductActive));
  const [allProducts, setAllProducts] = useState<Product[]>(initial);
  const [orders, setOrders] = useState<Order[]>(DEMO_MODE ? DEMO_ORDERS : []);

  // Prodotti
  useEffect(() => {
    if (!db) return;
    const productsRef = collection(db, 'products');

    const unsubProducts = onSnapshot(productsRef, (snapshot) => {
      if (!snapshot.empty) {
        const loadedProducts = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Product[];
        setAllProducts(loadedProducts);

        const visible = loadedProducts.filter(p => p.id !== TEST_PRODUCT_ID && isProductActive(p));

        // Modalità test: aggiunge il prodotto di prova in cima (se esiste su Firestore)
        const testProduct = loadedProducts.find(p => p.id === TEST_PRODUCT_ID);
        setProducts(IS_TEST_MODE && testProduct ? [testProduct, ...visible] : visible);

        // Un admin in modalità test crea il prodotto di prova se manca
        if (IS_TEST_MODE && isFullAdmin && !testProduct) {
          setDoc(doc(productsRef, TEST_PRODUCT_ID), TEST_PRODUCT)
            .catch(err => console.warn("Test product create error:", err));
        }
      } else if (isFullAdmin) {
        // Catalogo vuoto: solo un admin può crearlo (le regole lo impediscono agli altri)
        INITIAL_PRODUCTS.forEach(p => {
          setDoc(doc(productsRef, p.id), { ...p, active: true })
            .catch(err => console.warn("Seed error:", err));
        });
      }
    }, (err) => console.warn("Products sync error:", err));

    return () => unsubProducts();
  }, [isFullAdmin]);

  // Ordini: solo per admin
  useEffect(() => {
    if (!db || !isAdmin) {
      if (db) setOrders([]);
      return;
    }
    const ordersRef = collection(db, 'orders');

    const unsubOrders = onSnapshot(ordersRef, (snapshot) => {
      const loadedOrders = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Order[];
      loadedOrders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setOrders(loadedOrders);
    }, (err) => console.warn("Orders sync error:", err));

    return () => unsubOrders();
  }, [isAdmin]);

  return { products, setProducts, allProducts, setAllProducts, orders, setOrders };
}
