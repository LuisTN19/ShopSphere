const API_URL = 'http://127.0.0.1:8000/api';
const money = n => '$' + Number(n).toFixed(2);
const user = JSON.parse(localStorage.getItem('shopsphere_user') || 'null');
const token = localStorage.getItem('shopsphere_token');

if (!token || !user || user.role !== 'admin') {
  window.location.href = 'index.html';
}


let allProducts = [];

function notify(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.style.display = 'none', 2800);
}

async function fetchInventory() {
  try {
    const res = await fetch(`${API_URL}/products`);
    allProducts = await res.json();
    renderTable();
  } catch (err) {
    notify('Could not load products.');
  }
}

function renderTable() {
  const tbody = document.getElementById('adminProductsList');
  tbody.innerHTML = allProducts.map(p => `
    <tr>
      <td style="display:flex;align-items:center;gap:10px;">
        <img src="${p.img}" alt="${p.name}">
        <strong>${p.name}</strong>
      </td>
      <td>${p.category}</td>
      <td>${money(p.price)}</td>
      <td>${p.stock}</td>
      <td style="white-space:nowrap;">
        <button class="btn-sm" onclick="startEdit(${p.id})">Edit</button>
        <button class="btn-sm btn-del" onclick="deleteProduct(${p.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

window.startEdit = (id) => {
  const p = allProducts.find(item => item.id === id);
  if (!p) return;

  document.getElementById('editId').value = p.id;
  document.getElementById('prodName').value = p.name;
  document.getElementById('prodCategory').value = p.category;
  document.getElementById('prodPrice').value = p.price;
  document.getElementById('prodOldPrice').value = p.old || '';
  document.getElementById('prodStock').value = p.stock;
  document.getElementById('prodTag').value = p.tag || '';
  document.getElementById('prodImg').value = p.img;

  document.getElementById('formTitle').textContent = `Edit Product #${p.id}`;
  document.getElementById('saveBtn').textContent = 'Update Product ↗';
  document.getElementById('cancelEditBtn').style.display = 'block';
};

function resetForm() {
  document.getElementById('productForm').reset();
  document.getElementById('editId').value = '';
  document.getElementById('formTitle').textContent = 'Add New Product';
  document.getElementById('saveBtn').textContent = 'Save Product ↗';
  document.getElementById('cancelEditBtn').style.display = 'none';
}

document.getElementById('cancelEditBtn').onclick = resetForm;

document.getElementById('productForm').addEventListener('submit', async e => {
  e.preventDefault();
  const editId = document.getElementById('editId').value;

  const payload = {
    name: document.getElementById('prodName').value.trim(),
    category: document.getElementById('prodCategory').value,
    price: Number(document.getElementById('prodPrice').value),
    old_price: document.getElementById('prodOldPrice').value ? Number(document.getElementById('prodOldPrice').value) : null,
    stock: Number(document.getElementById('prodStock').value),
    tag: document.getElementById('prodTag').value.trim(),
    image_url: document.getElementById('prodImg').value.trim()
  };

  const url = editId ? `${API_URL}/products/${editId}` : `${API_URL}/products`;
  const method = editId ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Operation failed');

    notify(data.message);
    resetForm();
    fetchInventory();
  } catch (err) {
    notify(err.message);
  }
});

window.deleteProduct = async (id) => {
  if (!confirm('Are you sure you want to delete this product?')) return;

  try {
    const res = await fetch(`${API_URL}/products/${id}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Could not delete product');

    notify(data.message);
    fetchInventory();
  } catch (err) {
    notify(err.message);
  }
};

fetchInventory();
