const API_URL = 'http://127.0.0.1:8000/api';
const money = n => '$' + Number(n).toFixed(2);

const user = JSON.parse(localStorage.getItem('shopsphere_user') || 'null');
const token = localStorage.getItem('shopsphere_token');

if (!user || !token) {
  window.location.href = 'login.html';
}

const cartKey = `shopsphere_cart_user_${user.id}`;
const cart = JSON.parse(localStorage.getItem(cartKey) || '[]');

if (!cart.length) {
  window.location.href = 'index.html';
}

function notify(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.style.display = 'none', 2800);
}

// Pre-fill user name
document.getElementById('shipName').value = user.name || '';
document.getElementById('cardName').value = user.name || '';

// Auto-format card number with spaces
document.getElementById('cardNumber').addEventListener('input', e => {
  const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
  e.target.value = digits.replace(/(.{4})/g, '$1 ').trim();
});

// Auto-format expiry MM/YY
document.getElementById('cardExpiry').addEventListener('input', e => {
  const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
  e.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
});

async function initSummary() {
  try {
    const res = await fetch(`${API_URL}/products`);
    const products = await res.json();

    const counts = {};
    cart.forEach(id => counts[id] = (counts[id] || 0) + 1);

    let subtotal = 0;
    const rows = Object.entries(counts).map(([id, qty]) => {
      const p = products.find(item => item.id === Number(id));
      if (!p) return '';
      const lineTotal = Number(p.price) * qty;
      subtotal += lineTotal;
      return `
        <div class="summary-item">
          <span>${p.name} <strong>× ${qty}</strong></span>
          <span>${money(lineTotal)}</span>
        </div>
      `;
    }).join('');

    document.getElementById('summaryItems').innerHTML = rows;
    document.getElementById('shippingCost').textContent = subtotal >= 75 ? 'Free' : '$0.00 (Promo)';
    document.getElementById('summaryTotal').textContent = money(subtotal);
  } catch (err) {
    notify('Could not load cart summary.');
  }
}

document.getElementById('checkoutForm').addEventListener('submit', async e => {
  e.preventDefault();
  const payBtn = document.getElementById('payBtn');
  payBtn.disabled = true;
  payBtn.textContent = 'Processing payment...';

  const street = document.getElementById('shipStreet').value.trim();
  const city = document.getElementById('shipCity').value.trim();
  const zip = document.getElementById('shipZip').value.trim();
  const fullAddress = `${street}, ${city} (${zip})`;

  const counts = {};
  cart.forEach(id => counts[id] = (counts[id] || 0) + 1);
  const items = Object.entries(counts).map(([product_id, quantity]) => ({
    product_id: Number(product_id),
    quantity
  }));

  try {
    // Brief simulated payment processing delay
    await new Promise(r => setTimeout(r, 800));

    const res = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        shipping_address: fullAddress,
        items
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Payment failed');

    localStorage.setItem(cartKey, '[]');
    notify(`Payment approved! Order #${data.order.id} confirmed.`);
    setTimeout(() => window.location.href = 'orders.html', 1100);
  } catch (err) {
    notify(err.message);
    payBtn.disabled = false;
    payBtn.textContent = 'Pay & Place Order ↗';
  }
});

initSummary();
