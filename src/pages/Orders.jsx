import React from 'react';
import CrudPage from '../components/CrudPage.jsx';
import { fetchOrders, fetchOrderItems, orderCrud } from '../lib/api.js';
import { peso, dateTime } from '../lib/format.js';
import './od.css';

let ITEMS = {};
async function fetchOrdersWithItems() {
  const [o, i] = await Promise.all([fetchOrders(), fetchOrderItems()]);
  const m = {};
  (i.items || []).forEach((it) => { (m[it.order_id] = m[it.order_id] || []).push(it); });
  ITEMS = m;
  return o;
}

export default function Orders() { // XMARKET_RECEIPT_VIEW_COLUMN
  return (
    <div className="od">
    <CrudPage
      title="Orders"
      subtitle="Customer orders"
      fetcher={fetchOrdersWithItems}
      searchKeys={['order_code', 'email', 'name', 'status']}
      columns={[
        { key: 'order_code', label: 'Code', render: (r) => <b>{r.order_code}</b> },
        { key: 'name', label: 'Buyer', render: (r) => r.name || '—' },
        { key: 'email', label: 'Email', hidden: true, render: (r) => r.email || '—' },
        { key: 'mobile', label: 'Mobile', hidden: true, render: (r) => r.mobile || '—' },
        { key: 'items', label: 'Items', render: (r) => (ITEMS[r.id] || []).length === 0 ? '—' : (
          <div style={{ fontSize: 12, minWidth: 180 }}>
            {(ITEMS[r.id] || []).map((it) => (
              <div key={it.id}>{it.name}{it.variant ? ' (' + it.variant + ')' : ''} × {it.quantity} · {peso(Number(it.price) * Number(it.quantity))}</div>
            ))}
          </div>) },
        { key: 'subtotal', label: 'Subtotal', hidden: true, render: (r) => peso(r.subtotal) },
        { key: 'discount', label: 'Discount', hidden: true, render: (r) => peso(r.discount) },
        { key: 'shipping_fee', label: 'Shipping', hidden: true, render: (r) => peso(r.shipping_fee) },
        { key: 'total', label: 'Total', render: (r) => <b>{peso(Math.max(0, (Number(r.subtotal) || 0) - (Number(r.discount) || 0)) + (Number(r.shipping_fee) || 0))}</b> },
        { key: 'payment_method', label: 'Payment', render: (r) => r.payment_method || '—' },
        { key: 'delivery_method', label: 'Delivery', hidden: true, render: (r) => r.delivery_method || '—' },
        { key: 'status', label: 'Status', render: (r) => {
          const s = (r.status || 'pending').toLowerCase();
          return <span className={`neu-badge badge-${s}`}>{s}</span>;
        } },
        { key: 'created_at', label: 'Date', render: (r) => dateTime(r.created_at) },
      ]}
      formFields={[
        { key: 'order_code', label: 'Order code', required: true },
        { key: 'name', label: 'Buyer name' },
        { key: 'email', label: 'Email' },
        { key: 'mobile', label: 'Mobile' },
        { key: 'instructions', label: 'Instructions', type: 'textarea' },
        { key: 'subtotal', label: 'Subtotal', type: 'number', default: 0 },
        { key: 'discount', label: 'Discount', type: 'number', default: 0 },
        { key: 'shipping_fee', label: 'Shipping', type: 'number', default: 0 },
        { key: 'total', label: 'Total', type: 'number', default: 0 },
        { key: 'payment_method', label: 'Payment method', type: 'select',
          options: ['cod', 'gcash', 'maya', 'bank'] },
        { key: 'delivery_method', label: 'Delivery', type: 'select',
          options: ['doortodoor', 'delivery'] },
        { key: 'status', label: 'Status', type: 'select',
          options: ['pending', 'paid', 'shipped', 'delivered', 'completed', 'cancelled'],
          default: 'pending' },
      ]}
      extraRowActions={(row, { update }) => (
        <select className="neu-input-sm" aria-label="Change order status" value={(row.status || 'pending').toLowerCase()}
          onChange={(e) => {
            const v = e.target.value;
            if (v === 'cancelled' && !window.confirm('Cancel this order?')) return;
            update(row.id, { status: v });
          }}>
          {['pending', 'paid', 'shipped', 'delivered', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      )}
      statusKey="status"
      statusOptions={['pending', 'paid', 'shipped', 'delivered', 'completed', 'cancelled']}
      onCreate={orderCrud.create}
      onUpdate={orderCrud.update}
      onDelete={orderCrud.remove}
    />
    </div>
  );
}
