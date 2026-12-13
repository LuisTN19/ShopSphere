const API_URL = 'http://127.0.0.1:8000/api';
const money = n => '$' + Number(n).toFixed(2);
const user = JSON.parse(localStorage.getItem('shopsphere_user') || 'null');
const token = localStorage.getItem('shopsphere_token');

if (!token || !user) {
  window.location.href = 'login.html';
}

function notify(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.style.display = 'none', 2800);
}

// Live image preview when selecting a file from PC
document.getElementById('itemPhoto').addEventListener('change', e => {
  const file = e.target.files[0];
  const preview = document.getElementById('previewBox');
  if (file) {
    preview.src = URL.createObjectURL(file);
    preview.style.display = 'block';
  } else {
    preview.style.display = 'none';
  }
});

async function loadMyListings() {
  try {
    const res = await fetch(`${API_URL}/products`);
    const all = await res.json();
    const mine = all.filter(p => p.user_id === user.id);

    const container = document.getElementById('myListings');
    container.innerHTML = mine.length
      ? mine.map(p => `
          <div class="my-item">
            <div style="display:flex;align-items:center;gap:12px;">
              <img src="${p.img}" alt="${p.name}" style="width:52px;height:52px;object-fit:cover;border-radius:10px;">
              <div>
                <strong>${p.name}</strong><br>
                <small style="color:#666;">${p.category} · ${money(p.price)} · Stock: ${p.stock}</small>
              </div>
            </div>
            <button class="btn-del" onclick="removeMyItem(${p.id})">Remove</button>
          </div>
        `).join('')
      : '<p style="color:#666;">You have not listed any items yet.</p>';
  } catch (err) {
    notify('Could not load your items.');
  }
}

document.getElementById('sellForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('publishBtn');
  btn.disabled = true;
  btn.textContent = 'Uploading...';

  const formData = new FormData();
  formData.append('name', document.getElementById('itemName').value.trim());
  formData.append('category', document.getElementById('itemCategory').value);
  formData.append('price', document.getElementById('itemPrice').value);
  formData.append('stock', document.getElementById('itemStock').value);
  formData.append('tag', 'Community');
  formData.append('image_file', document.getElementById('itemPhoto').files[0]);

  try {
    const res = await fetch(`${API_URL}/products`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not publish item');

    notify('Your item is now live in the store!');
    document.getElementById('sellForm').reset();
    document.getElementById('previewBox').style.display = 'none';
    loadMyListings();
  } catch (err) {
    notify(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Publish to Store ↗';
  }
});

window.removeMyItem = async (id) => {
  if (!confirm('Remove this listing?')) return;
  try {
    const res = await fetch(`${API_URL}/products/${id}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Error removing item');
    notify(data.message);
    loadMyListings();
  } catch (err) {
    notify(err.message);
  }
};

loadMyListings();
