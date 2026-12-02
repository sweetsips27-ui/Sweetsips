(() => {
  const products = {
    signature: { name: 'Fondue Signature', scent: 'Signature · 12 oz', price: 28 },
    sunday: { name: 'Sunday Slowdown', scent: 'Vanilla · soft woods · 12 oz', price: 28 },
    orange: { name: 'Orange Hour', scent: 'Sweet orange · clove · 12 oz', price: 28 },
    golden: { name: 'Golden Hour', scent: 'Amber · bergamot · 12 oz', price: 28 },
    fresh: { name: 'Fresh Start', scent: 'Eucalyptus · cedar · 12 oz', price: 28 }
  };
  const key = 'fondue-cart-v1';
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(key) || '{}'); } catch { cart = {}; }
  const save = () => { try { localStorage.setItem(key, JSON.stringify(cart)); } catch {} };
  const money = amount => `$${amount.toFixed(2)}`;
  const count = () => Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const panel = document.querySelector('[data-cart-panel]');
  const overlay = document.querySelector('[data-cart-overlay]');
  const open = () => { panel?.classList.add('open'); overlay?.classList.add('open'); panel?.setAttribute('aria-hidden','false'); };
  const close = () => { panel?.classList.remove('open'); overlay?.classList.remove('open'); panel?.setAttribute('aria-hidden','true'); };
  const render = () => {
    document.querySelectorAll('[data-cart-count]').forEach(el => el.textContent = count());
    const items = document.querySelector('[data-cart-items]');
    const totalEl = document.querySelector('[data-cart-total]');
    const checkout = document.querySelector('[data-checkout]');
    if (!items) return;
    const ids = Object.keys(cart).filter(id => products[id] && cart[id] > 0);
    let total = 0;
    if (!ids.length) items.innerHTML = '<p class="empty-cart">Your cart is taking a little breather.</p>';
    else items.innerHTML = ids.map(id => {
      const p = products[id], qty = cart[id]; total += p.price * qty;
      return `<div class="cart-item"><div><h3>${p.name}</h3><p>${p.scent}</p><div class="cart-item-controls"><button data-qty="${id}" data-delta="-1" aria-label="Remove one ${p.name}">−</button><span>${qty}</span><button data-qty="${id}" data-delta="1" aria-label="Add one ${p.name}">+</button></div></div><span class="cart-item-price">${money(p.price * qty)}</span></div>`;
    }).join('');
    if (totalEl) totalEl.textContent = money(total);
    if (checkout) {
      const lines = ids.map(id => `${products[id].name} (${products[id].scent}) x ${cart[id]} — ${money(products[id].price * cart[id])}`);
      const body = `Hi Fondue,\n\nI'd like to ask about this order:\n${lines.join('\n')}\n\nSubtotal: ${money(total)}\n\nPlease let me know about availability and shipping.`;
      checkout.href = `mailto:hello@fonduecandles.com?subject=${encodeURIComponent('Fondue candle order request')}&body=${encodeURIComponent(body)}`;
    }
  };
  document.addEventListener('click', event => {
    const add = event.target.closest('[data-add-to-cart]');
    if (add) { const id = add.dataset.addToCart; cart[id] = (cart[id] || 0) + 1; save(); render(); open(); }
    if (event.target.closest('[data-cart-open]')) open();
    if (event.target.closest('[data-cart-close]') || event.target.matches('[data-cart-overlay]')) close();
    const qty = event.target.closest('[data-qty]');
    if (qty) { const id = qty.dataset.qty; cart[id] = (cart[id] || 0) + Number(qty.dataset.delta); if (cart[id] <= 0) delete cart[id]; save(); render(); }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  render();
})();
