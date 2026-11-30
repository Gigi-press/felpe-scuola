import { STYLE_LEGEND, UNIVERSAL_DESCRIPTION, UNIVERSAL_TAGLINE } from './constants';
import type { Order, Product } from './types';

/*
 * Dati di esempio per la modalità demo locale (?demo=1, solo con npm run dev).
 * Riproducono la situazione reale: vecchi stili A–F nascosti e stili G–K con i nomi vecchi,
 * così si può provare anche il pulsante "Rinomina G–K in A–E".
 */

const stock = () => ({ XS: 5, S: 10, M: 12, L: 10, XL: 6, '2XL': 3, '3XL': 2 });

const product = (letter: string, active: boolean): Product => ({
  id: `hoodie-${letter.toLowerCase()}`,
  name: `Felpa Stile ${letter}`,
  badge: `Stile ${letter}`,
  tagline: UNIVERSAL_TAGLINE,
  description: UNIVERSAL_DESCRIPTION,
  originalPrice: 25,
  price: 20,
  image: `/stile-${letter.toLowerCase()}.jpg`,
  stock: stock(),
  active,
});

export const DEMO_PRODUCTS: Product[] = [
  ...'ABCDEF'.split('').map(l => product(l, false)),
  ...STYLE_LEGEND.map(s => product(s.oldLetter, true)),
];

const item = (letter: string, size: string, quantity: number) => ({
  productId: `hoodie-${letter.toLowerCase()}`,
  productName: `Felpa Stile ${letter}`,
  price: 20,
  size,
  quantity,
});

const now = Date.now();
const PAYMENT = 'Contanti ai rappresentanti d\'istituto (Pre-consegna)';

export const DEMO_ORDERS: Order[] = [
  {
    id: 'demo-1',
    orderCode: 'DIVINI-DEMO01',
    customer: { firstName: 'Mario', lastName: 'Rossi', email: 'mario.rossi@divini.org', phone: '', role: 'studente', location: '4B INF', notes: '' },
    items: [item('G', 'M', 1), item('K', 'L', 2)],
    totalAmount: 60,
    paymentMethod: PAYMENT,
    status: 'In attesa',
    createdAt: now - 3_600_000,
  },
  {
    id: 'demo-2',
    orderCode: 'DIVINI-DEMO02',
    customer: { firstName: 'Laura', lastName: 'Bianchi', email: 'laura.bianchi@divini.org', phone: '', role: 'docente', location: 'Matematica', notes: 'Consegnare il martedì' },
    items: [item('I', 'S', 1)],
    totalAmount: 20,
    paymentMethod: PAYMENT,
    status: 'Pronto per consegna',
    createdAt: now - 2 * 86_400_000,
  },
  {
    id: 'demo-3',
    orderCode: 'DIVINI-DEMO03',
    customer: { firstName: 'Paolo', lastName: 'Verdi', email: 'paolo@example.com', phone: '3331234567', role: 'esterno', location: '', notes: '' },
    items: [item('H', 'XL', 1), item('J', 'XL', 1)],
    totalAmount: 40,
    paymentMethod: PAYMENT,
    status: 'Consegnato e Incassato',
    createdAt: now - 5 * 86_400_000,
  },
];
