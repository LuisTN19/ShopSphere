const API_URL = 'http://127.0.0.1:8000/api';
const money = n => '$' + Number(n).toFixed(2);

async function loadOrders() {
  const token = localStorage.getItem('shopsphere_token');
  const container = document.getElementById('ordersList');

  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  try {
    const res = await fetch(`${API_URL}/orders`, {
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (res.status === 401) {
      window.location.href = 'login.html';
      return;
    }

    const orders = await res.json();

    if (!orders.length) {
      container.innerHTML = '<p class="empty">You have no orders yet. Start shopping!</p>';
      return;
    }

    container.innerHTML = orders.map(order => {
      const date = new Date(order.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });

      const itemsHtml = order.items.map(item => `
        <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(0,0,0,0.06);">
          <span>${item.product ? item.product.name : 'Product'} × ${item.quantity}</span>
          <strong>${money(item.unit_price * item.quantity)}</strong>
        </div>
      `).join('');

      return `
        <article style="background:#fff;border:1px solid rgba(0,0,0,0.08);border-radius:16px;padding:24px;margin-bottom:20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
            <div>
              <strong style="font-size:1.1rem;">Order #${order.id}</strong>
              <span style="color:#666;margin-left:10px;">${date}</span>
            </div>
            <span class="badge" style="position:static;text-transform:uppercase;">${order.status}</span>
          </div>
          <p style="color:#555;font-size:0.92rem;margin-bottom:14px;">
            <strong>Shipping to:</strong> ${order.shipping_address}
          </p>
          <div style="margin-bottom:14px;">${itemsHtml}</div>
          <div style="display:flex;justify-content:space-between;font-size:1.05rem;">
            <span>Total Paid</span>
            <strong>${money(order.total_amount)}</strong>
          </div>
        </article>
      `;
    }).join('');
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p class="empty">Could not load your orders. Make sure Laravel is running.</p>';
  }
}

loadOrders();
