import {useEffect} from 'react';
import {X} from 'lucide-react';
import {OrderRecord} from '../types';

interface OrdersModalProps {
  isOpen: boolean;
  orders: OrderRecord[];
  currencySymbol?: string;
  onClose: () => void;
}

export function OrdersModal({
  isOpen,
  orders,
  currencySymbol = '$',
  onClose,
}: OrdersModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="orders-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto border border-[#E5E5E2] bg-[#FAFAFA] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E5E2] pb-4">
          <h2
            id="orders-modal-title"
            className="font-display text-2xl font-semibold text-[#141413]"
          >
            Order Archive
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close orders"
            className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] transition-colors hover:bg-[#141413] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-display text-xl text-[#141413]">
              No orders placed yet
            </p>
            <p className="mt-2 text-sm text-[#575753]">
              Completed purchases appear here with full itemization and shipping status.
            </p>
          </div>
        ) : (
          <ul className="mt-5 space-y-4">
            {orders.map((order) => (
              <li
                key={order.id}
                className="border border-[#E5E5E2] bg-white p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F0F0EC] pb-3">
                  <div>
                    <span className="text-sm font-semibold text-[#141413] tabular-nums">
                      Order #{order.id}
                    </span>
                    <span className="mx-2 text-[#C8C8C3]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-[#575753]">
                      {new Date(order.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-[#2C4A3E]">
                    {order.status}
                  </span>
                </div>

                <ul className="mt-3 space-y-1.5 text-sm">
                  {order.items.map((item) => (
                    <li
                      key={`${item.productId}-${item.variantLabel}`}
                      className="flex justify-between gap-4 text-[#141413]"
                    >
                      <span>
                        {item.quantity} × {item.name}{' '}
                        <span className="text-[#575753]">
                          ({item.variantLabel})
                        </span>
                      </span>
                      <span className="tabular-nums">
                        {currencySymbol}
                        {item.unitPrice * item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F0EC] pt-3 text-xs text-[#575753]">
                  <span>
                    Ship to {order.customerName}, {order.city} ·{' '}
                    {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card'}
                  </span>
                  <span className="text-sm font-semibold text-[#141413] tabular-nums">
                    Total {currencySymbol}
                    {order.total}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
