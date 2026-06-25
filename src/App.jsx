import React, { useEffect, useMemo, useState } from 'react';
import { loadData, saveData, uid, formatMoney, formatDate, balanceFor } from './utils.js';
import { Icon } from './icons.jsx';

const NAV = [
  { id: 'dashboard', label: 'Resumen', icon: Icon.Dashboard },
  { id: 'clientes', label: 'Clientes', icon: Icon.Users },
  { id: 'deudores', label: 'Deudores', icon: Icon.Alert },
  { id: 'pagos', label: 'Registrar pago', icon: Icon.Cash },
  { id: 'historial', label: 'Historial', icon: Icon.History },
];

export default function App() {
  const [data, setData] = useState(loadData);
  const [page, setPage] = useState('dashboard');
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null); // { type: 'cliente'|'movimiento', payload }

  useEffect(() => { saveData(data); }, [data]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const balances = useMemo(() => {
    const map = {};
    data.clients.forEach((c) => { map[c.id] = balanceFor(c.id, data.movements); });
    return map;
  }, [data]);

  const totalDeuda = useMemo(() => Object.values(balances).reduce((a, b) => a + Math.max(b, 0), 0), [balances]);
  const deudores = useMemo(() => data.clients.filter((c) => balances[c.id] > 0), [data.clients, balances]);
  const cobradoMes = useMemo(() => {
    const now = new Date();
    return data.movements
      .filter((m) => m.tipo === 'abono' && new Date(m.fecha).getMonth() === now.getMonth() && new Date(m.fecha).getFullYear() === now.getFullYear())
      .reduce((a, m) => a + m.monto, 0);
  }, [data.movements]);
  const ventasMes = useMemo(() => {
    const now = new Date();
    return data.movements
      .filter((m) => m.tipo === 'venta' && new Date(m.fecha).getMonth() === now.getMonth() && new Date(m.fecha).getFullYear() === now.getFullYear())
      .reduce((a, m) => a + m.monto, 0);
  }, [data.movements]);

  function notify(msg) { setToast(msg); }

  function addClient(form) {
    const c = { id: uid('c'), nombre: form.nombre.trim(), telefono: form.telefono.trim(), notas: form.notas.trim() };
    setData((d) => ({ ...d, clients: [c, ...d.clients] }));
    notify(`Cliente "${c.nombre}" agregado`);
  }

  function updateClient(id, form) {
    setData((d) => ({ ...d, clients: d.clients.map((c) => (c.id === id ? { ...c, ...form } : c)) }));
    notify('Cliente actualizado');
  }

  function deleteClient(id) {
    const c = data.clients.find((x) => x.id === id);
    setData((d) => ({
      ...d,
      clients: d.clients.filter((x) => x.id !== id),
      movements: d.movements.filter((m) => m.clientId !== id),
    }));
    notify(`Cliente "${c?.nombre}" eliminado`);
  }

  function addMovement(form) {
    const m = {
      id: uid('m'),
      clientId: form.clientId,
      tipo: form.tipo,
      monto: Number(form.monto),
      detalle: form.detalle.trim(),
      fecha: new Date().toISOString(),
    };
    setData((d) => ({ ...d, movements: [m, ...d.movements] }));
    const cliente = data.clients.find((c) => c.id === form.clientId);
    notify(`${form.tipo === 'venta' ? 'Venta' : 'Pago'} registrado para ${cliente?.nombre}`);
  }

  function deleteMovement(id) {
    setData((d) => ({ ...d, movements: d.movements.filter((m) => m.id !== id) }));
    notify('Movimiento eliminado');
  }

  return (
    <div className="app-shell">
      <Sidebar page={page} setPage={setPage} deudoresCount={deudores.length} />
      <main className="main">
        {page === 'dashboard' && (
          <Dashboard
            data={data}
            balances={balances}
            totalDeuda={totalDeuda}
            deudores={deudores}
            cobradoMes={cobradoMes}
            ventasMes={ventasMes}
            goTo={setPage}
          />
        )}
        {page === 'clientes' && (
          <Clientes
            clients={data.clients}
            balances={balances}
            onAdd={() => setModal({ type: 'cliente' })}
            onEdit={(c) => setModal({ type: 'cliente', payload: c })}
            onDelete={deleteClient}
            onCobrar={(c) => setModal({ type: 'movimiento', payload: { clientId: c.id, tipo: 'abono' } })}
          />
        )}
        {page === 'deudores' && (
          <Deudores deudores={deudores} balances={balances} onCobrar={(c) => setModal({ type: 'movimiento', payload: { clientId: c.id, tipo: 'abono' } })} />
        )}
        {page === 'pagos' && (
          <RegistrarPago clients={data.clients} onSubmit={addMovement} balances={balances} />
        )}
        {page === 'historial' && (
          <Historial movements={data.movements} clients={data.clients} onDelete={deleteMovement} />
        )}
      </main>

      {modal?.type === 'cliente' && (
        <ClienteModal
          initial={modal.payload}
          onClose={() => setModal(null)}
          onSave={(form) => {
            if (modal.payload) updateClient(modal.payload.id, form);
            else addClient(form);
            setModal(null);
          }}
        />
      )}
      {modal?.type === 'movimiento' && (
        <MovimientoModal
          clients={data.clients}
          initial={modal.payload}
          onClose={() => setModal(null)}
          onSave={(form) => { addMovement(form); setModal(null); }}
        />
      )}

      {toast && (
        <div className="toast">
          <Icon.Check style={{ color: '#3ddc84' }} />
          {toast}
        </div>
      )}
    </div>
  );
}

function Sidebar({ page, setPage, deudoresCount }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">RI<span>E</span></div>
        <div>
          <div className="brand-sub">Control de<br />pagos</div>
        </div>
      </div>
      {NAV.map((item) => {
        const ActiveIcon = item.icon;
        return (
          <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => setPage(item.id)}>
            <ActiveIcon />
            {item.label}
            {item.id === 'deudores' && deudoresCount > 0 && <span className="nav-badge">{deudoresCount}</span>}
          </button>
        );
      })}
      <div className="sidebar-footer">RIE © {new Date().getFullYear()}<br />Indumentaria</div>
    </aside>
  );
}

function Dashboard({ data, balances, totalDeuda, deudores, cobradoMes, ventasMes, goTo }) {
  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Hola, <span className="accent">RIE</span></h1>
          <div className="page-subtitle">Así está tu negocio hoy · {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        </div>
      </header>

      <div className="kpi-grid">
        <div className="glass kpi-card" style={{ animationDelay: '0ms' }}>
          <div className="kpi-label">Clientes totales</div>
          <div className="kpi-value">{data.clients.length}</div>
          <div className="kpi-delta">en tu cartera</div>
        </div>
        <div className="glass kpi-card" style={{ animationDelay: '60ms' }}>
          <div className="kpi-label">Deuda total pendiente</div>
          <div className="kpi-value red">{formatMoney(totalDeuda)}</div>
          <div className="kpi-delta">{deudores.length} cliente{deudores.length !== 1 && 's'} debiendo</div>
        </div>
        <div className="glass kpi-card" style={{ animationDelay: '120ms' }}>
          <div className="kpi-label">Cobrado este mes</div>
          <div className="kpi-value">{formatMoney(cobradoMes)}</div>
          <div className="kpi-delta">en abonos recibidos</div>
        </div>
        <div className="glass kpi-card" style={{ animationDelay: '180ms' }}>
          <div className="kpi-label">Ventas este mes</div>
          <div className="kpi-value">{formatMoney(ventasMes)}</div>
          <div className="kpi-delta">en prendas vendidas</div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Clientes que más deben</div>
        {deudores.length === 0 ? (
          <div className="glass empty-state">
            <span className="big">Todo en orden ✓</span>
            Ningún cliente tiene saldo pendiente.
          </div>
        ) : (
          <div className="clients-grid">
            {[...deudores].sort((a, b) => balances[b.id] - balances[a.id]).slice(0, 6).map((c) => (
              <ClientTag key={c.id} client={c} balance={balances[c.id]} onCobrar={() => goTo('deudores')} compact />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function ClientTag({ client, balance, onCobrar, onEdit, onDelete }) {
  const estado = balance > 0 ? 'debe' : balance < 0 ? 'parcial' : 'al-dia';
  const estadoLabel = balance > 0 ? 'Debe' : balance < 0 ? 'A favor' : 'Al día';
  return (
    <div className="tag-card">
      <div className="tag-perforation" />
      <div className="tag-hole" />
      <div className="tag-top">
        <div>
          <div className="tag-name">{client.nombre}</div>
          {client.telefono && <div className="tag-phone"><Icon.Phone style={{ marginRight: 4, verticalAlign: '-1px' }} />{client.telefono}</div>}
        </div>
        <div className={`stamp ${estado}`}>{estadoLabel}</div>
      </div>
      {client.notas && <div className="tag-row" style={{ color: 'var(--gris)', fontStyle: 'italic' }}>{client.notas}</div>}
      <div className={`tag-debt ${balance === 0 ? 'cero' : ''}`}>
        {balance === 0 ? formatMoney(0) : formatMoney(Math.abs(balance))}
      </div>
      <div className="tag-actions">
        {balance > 0 && onCobrar && (
          <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center', padding: '9px 14px', fontSize: 12 }} onClick={onCobrar}>
            <Icon.Cash style={{ width: 14, height: 14 }} /> Registrar pago
          </button>
        )}
        {onEdit && <button className="btn btn-ghost" onClick={onEdit}><Icon.Edit /></button>}
        {onDelete && <button className="btn btn-ghost" onClick={onDelete} style={{ color: 'var(--rojo)' }}><Icon.Trash /></button>}
      </div>
    </div>
  );
}

function Clientes({ clients, balances, onAdd, onEdit, onDelete, onCobrar }) {
  const [q, setQ] = useState('');
  const filtered = clients.filter((c) => c.nombre.toLowerCase().includes(q.toLowerCase()) || c.telefono.includes(q));
  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Mis <span className="accent">clientes</span></h1>
          <div className="page-subtitle">{clients.length} registrados</div>
        </div>
        <div className="toolbar">
          <div className="search-box">
            <Icon.Search />
            <input placeholder="Buscar por nombre o teléfono" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={onAdd}><Icon.Plus /> Nuevo cliente</button>
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="glass empty-state">
          <span className="big">Sin resultados</span>
          {clients.length === 0 ? 'Agregá tu primer cliente para empezar a llevar el control.' : 'Probá con otro nombre o teléfono.'}
        </div>
      ) : (
        <div className="clients-grid">
          {filtered.map((c) => (
            <ClientTag
              key={c.id}
              client={c}
              balance={balances[c.id]}
              onCobrar={balances[c.id] > 0 ? () => onCobrar(c) : null}
              onEdit={() => onEdit(c)}
              onDelete={() => { if (confirm(`¿Eliminar a ${c.nombre}? Se borrará también su historial.`)) onDelete(c.id); }}
            />
          ))}
        </div>
      )}
    </>
  );
}

function Deudores({ deudores, balances, onCobrar }) {
  const ordenados = [...deudores].sort((a, b) => balances[b.id] - balances[a.id]);
  const total = ordenados.reduce((a, c) => a + balances[c.id], 0);
  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Clientes que <span className="accent">adeudan</span></h1>
          <div className="page-subtitle">{ordenados.length} con saldo pendiente · total {formatMoney(total)}</div>
        </div>
      </header>

      {ordenados.length === 0 ? (
        <div className="glass empty-state">
          <span className="big">No hay deudas pendientes ✓</span>
          Todos tus clientes están al día.
        </div>
      ) : (
        <div className="clients-grid">
          {ordenados.map((c) => (
            <ClientTag key={c.id} client={c} balance={balances[c.id]} onCobrar={() => onCobrar(c)} />
          ))}
        </div>
      )}
    </>
  );
}

function RegistrarPago({ clients, onSubmit, balances }) {
  const [form, setForm] = useState({ clientId: clients[0]?.id || '', tipo: 'venta', monto: '', detalle: '' });

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.clientId || !form.monto) return;
    onSubmit(form);
    setForm({ ...form, monto: '', detalle: '' });
  }

  if (clients.length === 0) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Registrar <span className="accent">movimiento</span></h1>
        </header>
        <div className="glass empty-state">
          <span className="big">Necesitás un cliente primero</span>
          Agregá un cliente en la sección "Clientes" antes de registrar pagos.
        </div>
      </>
    );
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Registrar <span className="accent">movimiento</span></h1>
          <div className="page-subtitle">Sumá una venta o un abono al historial del cliente</div>
        </div>
      </header>

      <div className="glass" style={{ padding: 28, maxWidth: 480 }}>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Cliente</label>
            <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre} — saldo {formatMoney(balances[c.id] || 0)}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Tipo de movimiento</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className={`filter-chip ${form.tipo === 'venta' ? 'active' : ''}`} onClick={() => setForm({ ...form, tipo: 'venta' })} style={{ flex: 1 }}>Venta (genera deuda)</button>
              <button type="button" className={`filter-chip ${form.tipo === 'abono' ? 'active' : ''}`} onClick={() => setForm({ ...form, tipo: 'abono' })} style={{ flex: 1 }}>Abono (paga deuda)</button>
            </div>
          </div>
          <div className="field">
            <label>Monto</label>
            <input type="number" min="0" step="1" placeholder="0" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} required />
          </div>
          <div className="field">
            <label>Detalle</label>
            <input placeholder="Ej: campera de cuero, talle L" value={form.detalle} onChange={(e) => setForm({ ...form, detalle: e.target.value })} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} type="submit">
            <Icon.Plus /> Registrar
          </button>
        </form>
      </div>
    </>
  );
}

function Historial({ movements, clients, onDelete }) {
  const [filter, setFilter] = useState('todos');
  const clientName = (id) => clients.find((c) => c.id === id)?.nombre || '—';

  const filtered = movements
    .filter((m) => filter === 'todos' || m.tipo === filter)
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Historial de <span className="accent">movimientos</span></h1>
          <div className="page-subtitle">{movements.length} registros totales</div>
        </div>
        <div className="toolbar">
          <button className={`filter-chip ${filter === 'todos' ? 'active' : ''}`} onClick={() => setFilter('todos')}>Todos</button>
          <button className={`filter-chip ${filter === 'venta' ? 'active' : ''}`} onClick={() => setFilter('venta')}>Ventas</button>
          <button className={`filter-chip ${filter === 'abono' ? 'active' : ''}`} onClick={() => setFilter('abono')}>Abonos</button>
        </div>
      </header>

      <div className="glass" style={{ padding: 8 }}>
        {filtered.length === 0 ? (
          <div className="empty-state">
            <span className="big">Sin movimientos</span>
            Todavía no hay registros para este filtro.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th>Detalle</th>
                  <th>Monto</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr key={m.id}>
                    <td>{formatDate(m.fecha)}</td>
                    <td><b>{clientName(m.clientId)}</b></td>
                    <td><span className={`pill ${m.tipo}`}>{m.tipo === 'venta' ? 'Venta' : 'Abono'}</span></td>
                    <td>{m.detalle || '—'}</td>
                    <td className={m.tipo === 'venta' ? 'amount-neg' : 'amount-pos'}>
                      {m.tipo === 'venta' ? '+' : '−'} {formatMoney(m.monto)}
                    </td>
                    <td>
                      <button className="btn btn-ghost" onClick={() => { if (confirm('¿Eliminar este movimiento?')) onDelete(m.id); }}>
                        <Icon.Trash />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function ClienteModal({ initial, onClose, onSave }) {
  const [form, setForm] = useState({ nombre: initial?.nombre || '', telefono: initial?.telefono || '', notas: initial?.notas || '' });
  function handleSubmit(e) {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    onSave(form);
  }
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h3>{initial ? 'Editar cliente' : 'Nuevo cliente'}</h3>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Nombre completo</label>
            <input autoFocus value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Lucía Fernández" required />
          </div>
          <div className="field">
            <label>Teléfono</label>
            <input value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} placeholder="+54 9 ..." />
          </div>
          <div className="field">
            <label>Notas (talle, preferencias, etc.)</label>
            <input value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} placeholder="Opcional" />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MovimientoModal({ clients, initial, onClose, onSave }) {
  const [form, setForm] = useState({
    clientId: initial?.clientId || clients[0]?.id || '',
    tipo: initial?.tipo || 'abono',
    monto: '',
    detalle: '',
  });
  function handleSubmit(e) {
    e.preventDefault();
    if (!form.monto) return;
    onSave(form);
  }
  const cliente = clients.find((c) => c.id === form.clientId);
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h3>Registrar pago{cliente ? ` · ${cliente.nombre}` : ''}</h3>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Tipo de movimiento</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className={`filter-chip ${form.tipo === 'venta' ? 'active' : ''}`} onClick={() => setForm({ ...form, tipo: 'venta' })} style={{ flex: 1 }}>Venta</button>
              <button type="button" className={`filter-chip ${form.tipo === 'abono' ? 'active' : ''}`} onClick={() => setForm({ ...form, tipo: 'abono' })} style={{ flex: 1 }}>Abono</button>
            </div>
          </div>
          <div className="field">
            <label>Monto</label>
            <input autoFocus type="number" min="0" step="1" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} placeholder="0" required />
          </div>
          <div className="field">
            <label>Detalle</label>
            <input value={form.detalle} onChange={(e) => setForm({ ...form, detalle: e.target.value })} placeholder="Opcional" />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary">Confirmar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
