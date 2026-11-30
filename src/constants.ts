import type { OrderItem, Product } from './types';

export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

// Stili in vendita per i prodotti che non hanno ancora il campo "active"
// (quelli creati prima della sezione Catalogo). Dal pannello admin si può cambiare.
export const ACTIVE_PRODUCT_IDS = ['hoodie-g', 'hoodie-h', 'hoodie-i', 'hoodie-j', 'hoodie-k'];

/** Il prodotto è visibile nel negozio? (il prodotto test è gestito a parte) */
export function isProductActive(p: Product): boolean {
  return p.active ?? ACTIVE_PRODUCT_IDS.includes(p.id);
}

// Prezzo pieno usato per i prodotti vecchi che non hanno "originalPrice"
const LEGACY_ORIGINAL_PRICE = 25;

export function getOriginalPrice(p: Product): number {
  return p.originalPrice ?? LEGACY_ORIGINAL_PRICE;
}

// Email d'istituto: nome@divini.org (accetta anche sottodomini, es. @studenti.divini.org)
export const SCHOOL_EMAIL_DOMAIN = 'divini.org';
export function isSchoolEmail(email: string): boolean {
  return /^[^\s@]+@([a-z0-9-]+\.)*divini\.org$/i.test(email.trim());
}
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/**
 * Nome da mostrare per un capo di un ordine: quello attuale del prodotto nel catalogo
 * (così dopo una rinomina, es. Stile G → Stile A, anche gli ordini vecchi usano il nome nuovo).
 */
export function itemDisplayName(item: OrderItem, catalog: Product[]): string {
  return catalog.find(p => p.id === item.productId)?.name ?? item.productName;
}

/** 20 → "€20,00" */
export function formatPrice(n: number): string {
  return '€' + n.toFixed(2).replace('.', ',');
}

// Immagini già presenti nella cartella public/ (selezionabili quando si crea un prodotto)
export const AVAILABLE_IMAGES = 'abcdefghijk'.split('').map(l => `/stile-${l}.jpg`);

// Modalità test: si attiva aprendo il sito con ?test=1 (es. https://tuosito/?test=1)
export const IS_TEST_MODE =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('test');

// Prodotto di prova: visibile solo in modalità test. Viene creato su Firestore
// la prima volta che un admin entra con ?test=1. Gli ordini di prova vanno annullati dal pannello admin.
export const TEST_PRODUCT_ID = 'hoodie-test';
export const TEST_PRODUCT: Product = {
  id: TEST_PRODUCT_ID,
  name: 'PRODOTTO TEST (non ordinare)',
  tagline: 'Prodotto di prova per verificare ordini e scorte',
  description: 'Solo per prove interne. Gli ordini su questo prodotto vanno annullati dal pannello admin.',
  originalPrice: 1.00,
  price: 1.00,
  badge: 'TEST',
  image: '/stile-g.jpg',
  stock: { XS: 5, S: 5, M: 5, L: 5, XL: 5, '2XL': 5, '3XL': 5 }
};

// Descrizione Universale per tutti gli stili
export const UNIVERSAL_TAGLINE = "Felpa ufficiale d'istituto unisex con cappuccio e tasca a marsupio";
export const UNIVERSAL_DESCRIPTION = "Felpa unisex in cotone morbido e resistente con cappuccio e tasca frontale a marsupio. Design esclusivo caratterizzato dallo stemma ufficiale Divini sul petto e dall'iconica maxi-grafica verticale \"DIVINI\" stampata sulla schiena. Vestibilità comoda, ideale sia per la scuola che per il tempo libero.";

/**
 * Stili in vendita. Le foto (e gli ID su Firestore) sono ancora stile-g … stile-k,
 * ma per i clienti e i rappresentanti si chiamano Stile A … E.
 */
export const STYLE_LEGEND = [
  { letter: 'A', code: 'BR', id: 'hoodie-g', oldLetter: 'G', hoodie: 'Bianca', text: 'Rosa', hoodieColor: '#ffffff', textColor: '#f472b6' },
  { letter: 'B', code: 'BC', id: 'hoodie-h', oldLetter: 'H', hoodie: 'Blu', text: 'Celeste', hoodieColor: '#1d4ed8', textColor: '#38bdf8' },
  { letter: 'C', code: 'RR', id: 'hoodie-i', oldLetter: 'I', hoodie: 'Rosa', text: 'Rosa', hoodieColor: '#f9a8d4', textColor: '#c026d3' },
  { letter: 'D', code: 'BG', id: 'hoodie-j', oldLetter: 'J', hoodie: 'Bianca', text: 'Grigia', hoodieColor: '#ffffff', textColor: '#94a3b8' },
  { letter: 'E', code: 'BA', id: 'hoodie-k', oldLetter: 'K', hoodie: 'Blu', text: 'Arancione', hoodieColor: '#1d4ed8', textColor: '#f97316' },
] as const;

/** Promemoria colori di un prodotto (solo per gli stili A–E in vendita, altrimenti undefined). */
export function styleInfo(productId: string) {
  return STYLE_LEGEND.find(s => s.id === productId);
}

// Catalogo 5 Stili Attivi (Stile A–E, foto stile-g … stile-k) - Prezzo 20€ (scontato da 25€)
export const INITIAL_PRODUCTS: Product[] = STYLE_LEGEND.map(s => ({
  id: s.id,
  name: `Felpa Stile ${s.letter}`,
  tagline: UNIVERSAL_TAGLINE,
  description: UNIVERSAL_DESCRIPTION,
  originalPrice: 25.00,
  price: 20.00,
  badge: `Stile ${s.letter}`,
  image: `/stile-${s.oldLetter.toLowerCase()}.jpg`,
  stock: { XS: 10, S: 20, M: 30, L: 20, XL: 10, '2XL': 10, '3XL': 10 }
}));
