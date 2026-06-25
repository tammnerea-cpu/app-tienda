const STORAGE_KEY = 'rie_data_v1';

const seed = {
  clients: [
    { id: 'c1', nombre: 'Lucía Fernández', telefono: '+54 9 280 412 3344', notas: 'Talle M, prefiere remeras oversize' },
    { id: 'c2', nombre: 'Martín Goycochea', telefono: '+54 9 280 555 1212', notas: '' },
    { id: 'c3', nombre: 'Camila Ortiz', telefono: '+54 9 280 678 9090', notas: 'Cliente mayorista' },
  ],
  movements: [
    { id: 'm1', clientId: 'c1', tipo: 'venta', monto: 18500, detalle: 'Campera + jean', fecha: daysAgo(12) },
    { id: 'm2', clientId: 'c1', tipo: 'abono', monto: 8000, detalle: 'Pago parcial', fecha: daysAgo(5) },
    { id: 'm3', clientId: 'c2', tipo: 'venta', monto: 9200, detalle: '2 remeras', fecha: daysAgo(20) },
    { id: 'm4', clientId: 'c2', tipo: 'abono', monto: 9200, detalle: 'Pago total', fecha: daysAgo(18) },
    { id: 'm5', clientId: 'c3', tipo: 'venta', monto: 42000, detalle: 'Pedido mayorista x6', fecha: daysAgo(3) },
  ],
};

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return structuredClone(seed);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(seed);
  }
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatMoney(n) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n || 0);
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function balanceFor(clientId, movements) {
  return movements
    .filter((m) => m.clientId === clientId)
    .reduce((acc, m) => acc + (m.tipo === 'venta' ? m.monto : -m.monto), 0);
}
