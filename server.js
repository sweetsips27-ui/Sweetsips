import express from 'express';
import 'dotenv/config';
import { Client, Environment, OrdersController } from '@paypal/paypal-server-sdk';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const app = express();
const port = Number(process.env.PORT || 8080);
const siteDirectory = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: '16kb' }));

const candles = {
  lemon: ['Lemon & Parsley', 1800],
  spiced: ['Molasses & Spiced Butter', 1800],
  pesto: ['Pesto & Walnut', 1800],
  roasted: ['Roasted Butter & Molasses', 1800],
  garlic: ['Roasted Garlic Butter', 1800],
  strawberry: ['White Chocolate & Strawberry', 1800],
  apple: ['Apple & Cinnamon', 1800],
  tomato: ['Basil & Sun-Dried Tomato', 1800],
  onion: ['Caramelized Onion', 1800],
  paprika: ['Smoked Paprika Butter', 1800],
  almonds: ['Cream Cheese & Almonds', 1800],
  herbes: ['Intense Fines Herbes Butter', 1800],
  chocolate: ['Dark Chocolate & Sea Salt', 1800],
  rosemary: ['Olive Oil & Rosemary', 1800],
  honey: ['Brown Butter, Honey & Vanilla', 1800],
  coffee: ['Coffee & Cocoa', 1800],
  provolone: ['Melted Provolone Cheese', 1800],
  curry: ['Coconut Curry', 1800],
  parmesan: ['Golden Parmesan Butter', 1800],
  'holiday-chocolate': ['Holiday Hot Chocolate', 1800],
  gingerbread: ['Gingerbread', 1800]
};

const meltFlavors = {
  'roasted-garlic': 'Roasted Garlic Butter',
  'golden-parmesan': 'Golden Parmesan Butter',
  'pesto-walnuts': 'Pesto and Walnuts',
  'hot-honey': 'Hot Honey Butter',
  'roasted-dark-molasses': 'Roasted Butter and Dark Molasses',
  'basil-tomato': 'Basil and Sun-Dried Tomato',
  'vegan-coconut-curry': 'Vegan Tropics: Coconut Curry',
  'olive-rosemary': 'Olive Oil and Rosemary',
  'cream-cheese-almonds': 'Cream Cheese and Almonds',
  'fines-herbes': 'Intense Fines Herbes Butter',
  provolone: 'Melted Provolone Cheese',
  'smoked-paprika': 'Smoked Paprika Butter',
  'lemon-parsley': 'Lemon and Parsley',
  'caramelized-onion': 'Caramelized Onion',
  'molasses-spiced': 'Molasses and Spiced Butter',
  'dark-chocolate-sea-salt': 'Dark Chocolate and Sea Salt',
  'white-chocolate-strawberry': 'White Chocolate and Strawberry',
  'brown-butter-honey': 'Brown Butter, Honey and Vanilla',
  'apple-cinnamon': 'Apple and Cinnamon',
  'coffee-cocoa': 'Coffee and Cocoa',
  'white-chocolate-pistachio': 'White Chocolate and Pistachio',
  'peanut-butter-chocolate': 'Peanut Butter Chocolate',
  'sweet-coconut': 'Sweet Coconut Based',
  'hot-chocolate': 'Hot Chocolate',
  gingerbread: 'Gingerbread'
};

const clientId = process.env.PAYPAL_CLIENT_ID;
const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
const isProduction = process.env.PAYPAL_ENVIRONMENT === 'production';
const paypalReady = Boolean(clientId && clientSecret);
const ordersController = paypalReady
  ? new OrdersController(new Client({
      clientCredentialsAuthCredentials: {
        oAuthClientId: clientId,
        oAuthClientSecret: clientSecret
      },
      environment: isProduction ? Environment.Production : Environment.Sandbox,
      timeout: 30000
    }))
  : null;

app.get('/api/paypal-config', (_req, res) => {
  if (!paypalReady) return res.status(503).json({ error: 'Add both PayPal Sandbox credentials to the .env file, then restart the Sweet Sips server.' });
  res.json({ clientId, environment: isProduction ? 'production' : 'sandbox' });
});

function buildPayPalItems(cart) {
  if (!Array.isArray(cart) || cart.length === 0 || cart.length > 50) {
    throw new Error('Your cart is empty or has too many line items.');
  }

  const seen = new Set();
  return cart.map(({ id, quantity }) => {
    if (typeof id !== 'string' || seen.has(id)) throw new Error('The cart contains an invalid product.');
    seen.add(id);
    const count = Number(quantity);
    if (!Number.isInteger(count) || count < 1 || count > 99) throw new Error('A cart quantity is invalid.');

    let name, unitCents;
    if (id.startsWith('melt-')) {
      const flavor = meltFlavors[id.slice(5)];
      if (!flavor) throw new Error('A Butter Melt flavor is unavailable.');
      name = `Butter Melts — ${flavor}`;
      unitCents = 1200;
    } else {
      const candle = candles[id];
      if (!candle) throw new Error('A candle in your cart is unavailable.');
      [name, unitCents] = candle;
    }

    return {
      name,
      quantity: String(count),
      unitAmount: { currencyCode: 'USD', value: (unitCents / 100).toFixed(2) },
      sku: id
    };
  });
}

app.post('/api/orders', async (req, res) => {
  if (!ordersController) return res.status(503).json({ error: 'PayPal sandbox credentials are not configured.' });
  try {
    const items = buildPayPalItems(req.body?.cart);
    const totalCents = items.reduce((sum, item) => sum + Math.round(Number(item.unitAmount.value) * 100) * Number(item.quantity), 0);
    const total = (totalCents / 100).toFixed(2);
    const { body, ...httpResponse } = await ordersController.createOrder({
      body: {
        intent: 'CAPTURE',
        purchaseUnits: [{
          amount: {
            currencyCode: 'USD',
            value: total,
            breakdown: { itemTotal: { currencyCode: 'USD', value: total } }
          },
          items
        }]
      },
      prefer: 'return=representation'
    });
    res.status(httpResponse.statusCode).json(JSON.parse(body));
  } catch (error) {
    console.error('Failed to create PayPal order:', error.message);
    res.status(400).json({ error: 'Could not create the PayPal order. Check your cart and try again.' });
  }
});

app.post('/api/orders/:orderID/capture', async (req, res) => {
  if (!ordersController) return res.status(503).json({ error: 'PayPal sandbox credentials are not configured.' });
  try {
    const { body, ...httpResponse } = await ordersController.captureOrder({
      id: req.params.orderID,
      prefer: 'return=representation'
    });
    res.status(httpResponse.statusCode).json(JSON.parse(body));
  } catch (error) {
    console.error('Failed to capture PayPal order:', error.message);
    res.status(400).json({ error: 'Could not complete the PayPal payment.' });
  }
});

app.use(express.static(siteDirectory));
app.listen(port, () => console.log(`Sweet Sips is running at http://localhost:${port}`));
