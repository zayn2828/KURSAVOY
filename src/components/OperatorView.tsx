import { useState } from 'react';
import { AlertCircle, CheckCircle2, Truck, XCircle } from 'lucide-react';
import { formatCurrency, Language, OrderRecord, OrderStatus } from '../core';
import { TranslationDictionary } from '../i18n/translations';

interface OperatorViewProps {
  t: TranslationDictionary;
  language: Language;
  orders: OrderRecord[];
  onConfirmOrder: (orderId: string) => Promise<{ ok: boolean; error?: string }>;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<{ ok: boolean; error?: string }>;
}

export function OperatorView({
  t,
  language,
  orders,
  onConfirmOrder,
  onUpdateStatus,
}: OperatorViewProps) {
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const pendingOrders = orders.filter((o) => o.status === OrderStatus.PENDING);

  const handleConfirm = async (orderId: string) => {
    setBusyOrderId(orderId);
    try {
      const result = await onConfirmOrder(orderId);
      if (result.ok) {
        setFeedback({
          type: 'success',
          message: `${orderId} · ${t.operator.stockDeductedNotice}`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: `${t.operator.errorPrefix} ${result.error ?? ''}`,
        });
      }
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    setBusyOrderId(orderId);
    try {
      const result = await onUpdateStatus(orderId, status);
      if (!result.ok) {
        setFeedback({
          type: 'error',
          message: result.error || 'Unable to update order status.',
        });
      } else {
        setFeedback({
          type: 'success',
          message: `${orderId} · ${t.statuses[status]}`,
        });
      }
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-neutral-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-950">{t.operator.heading}</h1>
        <p className="text-sm text-neutral-600 mt-1">{t.operator.subtitle}</p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-md border text-sm flex items-center gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Pending Confirmation Queue */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-neutral-950">{t.operator.pendingQueue}</h2>
          <span className="font-mono text-xs tabular-nums text-neutral-600">
            {pendingOrders.length}
          </span>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="p-8 border border-neutral-200 rounded-lg bg-neutral-50 text-center text-sm text-neutral-600">
            {t.operator.noPending}
          </div>
        ) : (
          <div className="space-y-4">
            {pendingOrders.map((order) => {
              const busy = busyOrderId === order.id;
              return (
                <div
                  key={order.id}
                  className="p-5 bg-white border border-neutral-200 rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-500">
                      <span className="font-bold text-neutral-950">{order.id}</span>
                      <span>·</span>
                      <span className="font-semibold text-orange-600">{order.customerType}</span>
                      <span>·</span>
                      <span>{order.customer.deliveryTimeSlot}</span>
                      <span>·</span>
                      <span>{t.payments[order.paymentMethod]}</span>
                    </div>
                    <p className="text-sm font-bold text-neutral-950">
                      {order.customer.companyName || order.customer.fullName} —{' '}
                      <span className="font-mono tabular-nums">{formatCurrency(order.total, language)}</span>
                    </p>
                    <p className="text-xs text-neutral-600">
                      {order.customer.email} · {order.customer.phone}
                      {order.customer.taxId ? ` · ${t.orders.taxNumber}: ${order.customer.taxId}` : ''}
                    </p>
                    <p className="text-xs text-neutral-500">{order.customer.deliveryAddress}</p>
                    <p className="text-xs text-neutral-700 font-medium pt-1">
                      {order.items
                        .map((item) => `${item.sku} x ${item.packs} ${t.cart.packs} · ${item.name[language]}`)
                        .join(' / ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleConfirm(order.id)}
                      aria-label={`${t.operator.confirmOrder} ${order.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>{t.operator.confirmOrder}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusChange(order.id, OrderStatus.CANCELLED)}
                      aria-label={`${t.operator.cancelOrder} ${order.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-700 border border-neutral-300 hover:border-red-500 hover:text-red-600 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>{t.operator.cancelOrder}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* All Orders Table */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-neutral-950">{t.operator.activeOrders}</h2>
        <div className="overflow-x-auto border border-neutral-200 rounded-lg bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                <th className="py-3 px-4">{t.orders.orderId}</th>
                <th className="py-3 px-4">{t.orders.customer}</th>
                <th className="py-3 px-4">{t.orders.type}</th>
                <th className="py-3 px-4">{t.orders.status}</th>
                <th className="py-3 px-4 text-right">{t.orders.total}</th>
                <th className="py-3 px-4 text-right">{t.orders.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {orders.map((order) => {
                const busy = busyOrderId === order.id;
                return (
                  <tr key={order.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-neutral-950">
                      {order.id}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-neutral-900">
                        {order.customer.companyName || order.customer.fullName}
                      </p>
                      <p className="text-xs text-neutral-500">{order.customer.email}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-neutral-600">
                      {order.customerType}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-neutral-800">
                      {t.statuses[order.status]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                      {formatCurrency(order.total, language)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {order.status === OrderStatus.CONFIRMED && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(order.id, OrderStatus.SHIPPED)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-neutral-950 hover:bg-orange-500 disabled:opacity-50 rounded-md"
                        >
                          <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.operator.markShipped}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
