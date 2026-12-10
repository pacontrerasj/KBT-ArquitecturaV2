// CleanMarket Fintech SpA - Frontend EFT
const API_URL = (window.APP_CONFIG && window.APP_CONFIG.API_URL) || window.API_URL || '';
const USER_ID = getOrCreateUserId();
let pollTimer = null;

document.addEventListener('DOMContentLoaded', () => {
  if (!API_URL || API_URL.includes('__API_ID__')) {
    mostrarMensaje('Configura la URL de API Gateway en js/config.js antes de usar el frontend.', 'error');
  }
  cargarProductos();
  verCarrito();
});

function getOrCreateUserId() {
  const key = 'cleanmarket_user_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = 'user-' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(key, id);
  }
  return id;
}

async function apiFetch(path, options = {}) {
  const res = await fetch(API_URL + path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!res.ok) {
    const msg = data.error || data.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

async function cargarProductos() {
  try {
    const productos = await apiFetch('/api/products');
    renderizarTabla(Array.isArray(productos) ? productos : []);
    mostrarMensaje('Catalogo cargado', 'exito');
  } catch (e) {
    mostrarMensaje('Error al cargar productos: ' + e.message, 'error');
  }
}

function renderizarTabla(productos) {
  const tbody = document.getElementById('productos-body');
  tbody.innerHTML = '';
  productos.forEach(p => {
    const tr = document.createElement('tr');
    const nombre = escapeHtml(p.nombre || '');
    const desc = escapeHtml(p.descripcion || '-');
    const cat = escapeHtml(p.categoria || '-');
    tr.innerHTML = `
      <td>${p.id}</td>
      <td>${nombre}</td>
      <td>${desc}</td>
      <td>$${Number(p.precio).toLocaleString('es-CL')}</td>
      <td>${Number(p.stock)}</td>
      <td>${cat}</td>
      <td>
        <button class="btn-carrito" onclick="agregarCarrito(${p.id}, '${escapeJs(p.nombre || '')}')">+ Carrito</button>
        <button class="btn-editar" onclick="editarProducto(${p.id}, '${escapeJs(p.nombre || '')}', '${escapeJs(p.descripcion || '')}', ${Number(p.precio)}, ${Number(p.stock)}, '${escapeJs(p.categoria || '')}')">Editar</button>
        <button class="btn-eliminar" onclick="eliminarProducto(${p.id})">Eliminar</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

async function guardarProducto(event) {
  event.preventDefault();
  const id = document.getElementById('producto-id').value;
  const datos = {
    nombre: document.getElementById('nombre').value.trim(),
    descripcion: document.getElementById('descripcion').value.trim(),
    precio: Number(document.getElementById('precio').value),
    stock: parseInt(document.getElementById('stock').value, 10),
    categoria: document.getElementById('categoria').value.trim()
  };
  try {
    if (id) {
      await apiFetch('/api/products/' + id, { method: 'PUT', body: JSON.stringify(datos) });
      mostrarMensaje('Producto actualizado', 'exito');
    } else {
      await apiFetch('/api/products', { method: 'POST', body: JSON.stringify(datos) });
      mostrarMensaje('Producto creado', 'exito');
    }
    limpiarFormulario();
    cargarProductos();
  } catch (e) {
    mostrarMensaje('Error al guardar producto: ' + e.message, 'error');
  }
}

async function eliminarProducto(id) {
  if (!confirm('Eliminar producto?')) return;
  try {
    await apiFetch('/api/products/' + id, { method: 'DELETE' });
    mostrarMensaje('Producto eliminado', 'exito');
    cargarProductos();
  } catch (e) {
    mostrarMensaje('Error al eliminar producto: ' + e.message, 'error');
  }
}

async function agregarCarrito(productId, nombre) {
  const raw = prompt(`Cantidad para "${nombre}":`, '1');
  if (raw === null) return;
  const cantidad = parseInt(raw, 10);
  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    mostrarMensaje('Cantidad invalida', 'error');
    return;
  }
  try {
    // No se envia precio desde el cliente: el backend recalcula desde catalogo al crear la orden.
    await apiFetch('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ userId: USER_ID, productId: String(productId), nombre, precio: 0, cantidad })
    });
    mostrarMensaje('Producto agregado al carrito', 'exito');
    verCarrito();
  } catch (e) {
    mostrarMensaje('Error al agregar al carrito: ' + e.message, 'error');
  }
}

async function verCarrito() {
  try {
    const data = await apiFetch('/api/cart?userId=' + encodeURIComponent(USER_ID));
    const div = document.getElementById('carrito-contenido');
    if (!data.items || data.items.length === 0) {
      div.innerHTML = '<p>Carrito vacio</p>';
      return;
    }
    let html = '<ul>';
    data.items.forEach(i => {
      html += `<li>${escapeHtml(i.nombre)} x${i.cantidad} - $${(Number(i.precio) * Number(i.cantidad)).toLocaleString('es-CL')} <button onclick="quitarCarrito('${escapeJs(String(i.productId))}')">X</button></li>`;
    });
    html += `</ul><p><strong>Total referencial: $${Number(data.total || 0).toLocaleString('es-CL')}</strong></p>`;
    html += '<p><small>El total final se recalcula en backend al confirmar la orden.</small></p>';
    html += '<button class="btn-orden" onclick="crearOrden()">Confirmar Pedido</button>';
    div.innerHTML = html;
  } catch (e) {
    mostrarMensaje('Error al consultar carrito: ' + e.message, 'error');
  }
}

async function quitarCarrito(productId) {
  try {
    await apiFetch('/api/cart/' + encodeURIComponent(productId) + '?userId=' + encodeURIComponent(USER_ID), { method: 'DELETE' });
    verCarrito();
  } catch (e) {
    mostrarMensaje('Error al quitar producto: ' + e.message, 'error');
  }
}

async function crearOrden() {
  try {
    const data = await apiFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ userId: USER_ID })
    });
    mostrarMensaje(`Pedido recibido. Orden ${data.orderId} en estado ${data.estado}.`, 'info');
    setOrdenEstado(`Orden ${data.orderId}: pendiente de procesamiento...`);
    iniciarPollingOrden(data.orderId);
  } catch (e) {
    mostrarMensaje('Error al crear orden: ' + e.message, 'error');
  }
}

function iniciarPollingOrden(orderId) {
  if (pollTimer) clearInterval(pollTimer);
  let intentos = 0;
  const maxIntentos = 20; // ~60s
  const consultar = async () => {
    intentos += 1;
    try {
      const data = await apiFetch('/api/orders/' + encodeURIComponent(orderId));
      if (data.estado === 'procesado') {
        clearInterval(pollTimer); pollTimer = null;
        setOrdenEstado(`Orden ${orderId}: PROCESADA. Total final: $${Number(data.total).toLocaleString('es-CL')}.`);
        mostrarMensaje('Su pedido fue procesado correctamente.', 'exito');
        verCarrito();
        return;
      }
      if (data.estado === 'error') {
        clearInterval(pollTimer); pollTimer = null;
        setOrdenEstado(`Orden ${orderId}: ERROR al procesar.`);
        mostrarMensaje('La orden fallo en procesamiento.', 'error');
        return;
      }
      setOrdenEstado(`Orden ${orderId}: ${data.estado} (intento ${intentos}/${maxIntentos})...`);
    } catch (e) {
      setOrdenEstado(`Orden ${orderId}: no se pudo consultar estado (${e.message}).`);
    }
    if (intentos >= maxIntentos) {
      clearInterval(pollTimer); pollTimer = null;
      mostrarMensaje('La orden quedo pendiente de confirmacion. Revisa el estado mas tarde.', 'info');
    }
  };
  consultar();
  pollTimer = setInterval(consultar, 3000);
}

function setOrdenEstado(texto) {
  const el = document.getElementById('orden-estado');
  if (el) el.textContent = texto;
}

function editarProducto(id, n, d, p, s, c) {
  document.getElementById('producto-id').value = id;
  document.getElementById('nombre').value = n;
  document.getElementById('descripcion').value = d;
  document.getElementById('precio').value = p;
  document.getElementById('stock').value = s;
  document.getElementById('categoria').value = c;
  document.getElementById('form-titulo').textContent = 'Editar (ID:' + id + ')';
}
function cancelarEdicion() { limpiarFormulario(); }
function limpiarFormulario() {
  document.getElementById('producto-form').reset();
  document.getElementById('producto-id').value = '';
  document.getElementById('form-titulo').textContent = 'Nuevo Producto';
}
function mostrarMensaje(t, tipo) {
  const m = document.getElementById('mensaje');
  m.textContent = t;
  m.className = tipo === 'exito' ? 'mensaje-exito' : tipo === 'info' ? 'mensaje-info' : 'mensaje-error';
  setTimeout(() => { m.textContent = ''; m.className = ''; }, 5000);
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
}
function escapeJs(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' ');
}
