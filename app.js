(() => {
  const resultContainer = document.querySelector('#result-message');
  const resultMessage = (message, color = '') => {
    resultContainer.textContent = message;
    resultContainer.style.color = color;
  };

  async function loadPayPalSdk() {
    if (window.location.protocol === 'file:') {
      throw new Error('PayPal checkout needs the Sweet Sips server. Start it from the outputs folder, then open http://localhost:8080/product.html.');
    }
    const response = await fetch('/api/paypal-config');
    let config;
    try { config = await response.json(); }
    catch { throw new Error('Could not reach the Sweet Sips server. Open this page from http://localhost:8080/product.html.'); }
    if (!response.ok || !config.clientId) {
      throw new Error(config.error || 'PayPal Sandbox credentials are not configured.');
    }

    const sdkOptions = {
      'client-id': config.clientId,
      currency: 'USD',
      components: 'buttons',
      'enable-funding': 'venmo,paylater,card'
    };
    if (config.environment !== 'production') sdkOptions['buyer-country'] = 'US';
    const query = new URLSearchParams(sdkOptions);
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://www.paypal.com/sdk/js?${query.toString()}`;
      script.dataset.sdkIntegrationSource = 'developer-studio';
      script.onload = resolve;
      script.onerror = () => reject(new Error('PayPal could not be loaded. Check your internet connection and try again.'));
      document.head.appendChild(script);
    });
  }

  async function createOrder() {
    let savedCart = {};
    try { savedCart = JSON.parse(localStorage.getItem('fondue-cart-v1') || '{}'); } catch {}
    const cart = Object.entries(savedCart)
      .filter(([, quantity]) => Number.isInteger(Number(quantity)) && Number(quantity) > 0)
      .map(([id, quantity]) => ({ id, quantity: String(quantity) }));
    if (!cart.length) throw new Error('Add a candle or Butter Melts to your cart before checking out.');

    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cart })
    });
    const order = await response.json();
    if (!response.ok || !order.id) throw new Error(order.error || 'Could not create your PayPal order.');
    return order.id;
  }

  async function onApprove(data, actions) {
    try {
      const orderId = data.orderID || data.orderId;
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/capture`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const order = await response.json();
      const issue = order?.details?.[0];
      if (issue?.issue === 'INSTRUMENT_DECLINED') return actions.restart();
      if (!response.ok || issue) throw new Error(issue ? `${issue.issue}: ${issue.description}` : order.error || 'Payment could not be completed.');
      const capture = order?.purchase_units?.[0]?.payments?.captures?.[0];
      if (!capture) throw new Error('PayPal did not return a completed payment.');
      resultMessage(`Payment ${capture.status.toLowerCase()}. Thank you for your Sweet Sips order!`, 'green');
      document.dispatchEvent(new CustomEvent('sweet-sips-order-paid'));
      return order;
    } catch (error) {
      onError(error);
      throw error;
    }
  }

  function onCancel() {
    resultMessage('PayPal checkout was cancelled.', 'orange');
  }

  function onError(error) {
    console.error('PayPal checkout error:', error);
    const detail = error?.message || '';
    let message = 'An error occurred. Please try again.';
    if (detail.includes('INSUFFICIENT_FUNDS')) {
      message = 'Payment declined due to insufficient funds.';
    } else if (detail.includes('INSTRUMENT_DECLINED')) {
      message = 'Your payment method was declined. Please try another.';
    } else if (detail.includes('TRANSACTION_REFUSED')) {
      message = 'The transaction was refused. Please contact support.';
    } else if (detail.includes('DUPLICATE_INVOICE')) {
      message = 'This order was already processed. Refresh the page and try again.';
    } else if (detail) {
      message = detail;
    }
    resultMessage(message, 'crimson');
  }

  async function onLoad() {
    try {
      await loadPayPalSdk();
      const cartTotal = () => Number.parseFloat(
        document.querySelector('[data-cart-total]')?.textContent.replace(/[^\d.]/g, '') || '0'
      ) || 0;
      const paypalButtons = window.paypal.Buttons({
        style: { shape: 'rect', layout: 'vertical', color: 'gold', label: 'paypal' },
        message: { amount: cartTotal() },
        createOrder,
        onApprove,
        onCancel,
        onError
      });
      await paypalButtons.render('#paypal-button-container');
      document.addEventListener('sweet-sips-cart-updated', () => {
        const amount = cartTotal();
        if (amount > 0) paypalButtons.updateProps({ message: { amount } });
      });
    } catch (error) {
      console.error('PayPal setup failed:', error);
      resultMessage(error.message || 'PayPal checkout could not be set up.', 'crimson');
    }
  }

  onLoad();
})();
