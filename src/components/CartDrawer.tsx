import {useEffect, useState} from 'react';
import {User} from 'firebase/auth';
import {ArrowLeft, CheckCircle2, Minus, Plus, Trash2, X} from 'lucide-react';
import {createOrderInCloud, lookupCouponByCode} from '../lib/storeService';
import {
  CartItem,
  Coupon,
  GeneralSettings,
  OrderRecord,
  PaymentMethod,
  PluginConfig,
  Product,
} from '../types';
import {ProductVisual} from './ProductVisual';

interface CartDrawerProps {
  isOpen: boolean;
  products: Product[];
  user: User | null;
  items: CartItem[];
  settings: GeneralSettings;
  mobilePayPlugin?: PluginConfig;
  onClose: () => void;
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onOrderPlaced: (order: OrderRecord) => void;
}

export function CartDrawer({
  isOpen,
  products,
  user,
  items,
  settings,
  mobilePayPlugin,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderPlaced,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [promoInput, setPromoInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [promoError, setPromoError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    null,
  );

  const cur = settings.currencySymbol;
  const freeThreshold = settings.freeShippingThreshold;
  const shippingFee = settings.standardShippingFee;

  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [user, customerName, email]);

  useEffect(() => {
    if (!settings.enableCod && paymentMethod === 'cod') {
      setPaymentMethod('card');
    }
  }, [settings.enableCod, paymentMethod]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && items.length > 0 && step === 'confirmed') {
      setStep('bag');
    }
  }, [isOpen, items.length, step]);

  if (!isOpen) return null;

  const detailedItems = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const variant =
        product.variants.find((v) => v.id === item.variantId) ??
        product.variants[0];
      return {
        ...item,
        product,
        variant,
        lineTotal: product.price * item.quantity,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = detailedItems.reduce(
    (sum, entry) => sum + entry.lineTotal,
    0,
  );
  const discount =
    appliedCoupon && appliedCoupon.active && subtotal >= appliedCoupon.minOrder
      ? appliedCoupon.discountType === 'percent'
        ? Math.round(subtotal * (appliedCoupon.amount / 100))
        : Math.min(subtotal, appliedCoupon.amount)
      : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping =
    detailedItems.length === 0 || afterDiscount >= freeThreshold
      ? 0
      : shippingFee;
  const total = afterDiscount + shipping;
  const remainingForFreeShipping = Math.max(0, freeThreshold - afterDiscount);
  const freeShippingProgress =
    freeThreshold <= 0
      ? 100
      : Math.min(100, Math.round((afterDiscount / freeThreshold) * 100));

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const found = await lookupCouponByCode(code);
    if (!found || !found.active) {
      setPromoError('Coupon code is invalid or inactive.');
      setAppliedCoupon(null);
      return;
    }
    if (subtotal < found.minOrder) {
      setPromoError(`Minimum order of ${cur}${found.minOrder} required.`);
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(found);
    setPromoError('');
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !customerName.trim() ||
      !email.trim() ||
      !address.trim() ||
      !city.trim() ||
      !postalCode.trim()
    ) {
      setFormError('Please complete all required delivery fields.');
      return;
    }
    setFormError('');
    setSubmitting(true);

    const order: OrderRecord = {
      id: `KR-${Math.floor(1000 + Math.random() * 9000)}`,
      customerUid: user?.uid,
      createdAt: new Date().toISOString(),
      status: 'Confirmed — Preparing Shipment',
      customerName: customerName.trim(),
      email: email.trim(),
      address: address.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      paymentMethod,
      subtotal,
      discount,
      shipping,
      total,
      items: detailedItems.map((entry) => ({
        productId: entry.product.id,
        name: entry.product.name,
        variantLabel: entry.variant?.label ?? 'Standard',
        unitPrice: entry.product.price,
        quantity: entry.quantity,
      })),
    };

    try {
      if (user && user.emailVerified) {
        await createOrderInCloud(order, user.uid);
      }
      onOrderPlaced(order);
      setConfirmedOrder(order);
      setAppliedCoupon(null);
      setPromoInput('');
      setStep('confirmed');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to place order.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseDrawer = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={handleCloseDrawer}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E5E5E2] bg-[#FAFAFA] text-[#141413]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E5E2] px-6 py-4">
          <div className="flex items-center gap-3">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label="Back to bag"
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] hover:bg-[#F2F2F0]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-display text-2xl font-semibold text-[#141413]">
              {step === 'bag'
                ? 'Shopping Bag'
                : step === 'checkout'
                  ? 'Checkout'
                  : 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#E5E5E2] bg-white text-[#141413] transition-colors hover:bg-[#141413] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'bag' && (
          <>
            {detailedItems.length > 0 && (
              <div className="border-b border-[#E5E5E2] bg-white px-6 py-3">
                <div className="flex items-center justify-between text-xs text-[#575753] tabular-nums">
                  <span>
                    {remainingForFreeShipping === 0
                      ? 'Complimentary express shipping unlocked'
                      : `Add ${cur}${remainingForFreeShipping} more for free express shipping`}
                  </span>
                  <span>{freeShippingProgress}%</span>
                </div>
                <div className="mt-2 h-1 w-full bg-[#E5E5E2]">
                  <div
                    className="h-full bg-[#2C4A3E] transition-all duration-300"
                    style={{width: `${freeShippingProgress}%`}}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {detailedItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <p className="font-display text-2xl font-medium text-[#141413]">
                    Your bag is empty
                  </p>
                  <p className="mt-2 max-w-xs text-sm text-[#575753]">
                    Explore objects across home, audio, skincare, carry, and
                    everyday instruments.
                  </p>
                  <button
                    type="button"
                    onClick={handleCloseDrawer}
                    className="mt-6 min-h-[42px] cursor-pointer bg-[#141413] px-6 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#2C4A3E]"
                  >
                    Continue Browsing
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#E5E5E2]">
                  {detailedItems.map((entry) => (
                    <li
                      key={`${entry.productId}-${entry.variantId}`}
                      className="flex gap-4 py-4 first:pt-0"
                    >
                      <div className="w-24 shrink-0 border border-[#E5E5E2]">
                        <ProductVisual
                          name={entry.product.name}
                          image={entry.product.image}
                          illustrationId={entry.product.illustrationId}
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[#141413]">
                              {entry.product.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#575753]">
                              {entry.variant?.label ?? 'Standard'}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-[#141413] tabular-nums">
                            {cur}
                            {entry.lineTotal}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#E5E5E2] bg-white">
                            <button
                              type="button"
                              aria-label={`Decrease ${entry.product.name} quantity`}
                              onClick={() =>
                                onUpdateQty(entry.productId, entry.variantId, -1)
                              }
                              className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#141413] hover:bg-[#F2F2F0]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-medium text-[#141413] tabular-nums">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${entry.product.name} quantity`}
                              onClick={() =>
                                onUpdateQty(entry.productId, entry.variantId, 1)
                              }
                              className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#141413] hover:bg-[#F2F2F0]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onRemoveItem(entry.productId, entry.variantId)
                            }
                            aria-label={`Remove ${entry.product.name}`}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 px-2 text-xs text-[#575753] transition-colors hover:text-[#141413]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {detailedItems.length > 0 && (
              <div className="border-t border-[#E5E5E2] bg-white px-6 py-5">
                <form onSubmit={handleApplyPromo} className="mb-4 flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (e.g. KURA10)"
                    aria-label="Promo code"
                    className="min-h-[40px] flex-1 border border-[#E5E5E2] bg-[#FAFAFA] px-3 text-xs text-[#141413] placeholder:text-[#787872]"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] cursor-pointer border border-[#141413] px-4 text-xs font-medium text-[#141413] transition-colors hover:bg-[#141413] hover:text-white"
                  >
                    Apply
                  </button>
                </form>
                {promoError && (
                  <p className="mb-3 text-xs text-red-700">{promoError}</p>
                )}
                {appliedCoupon && (
                  <p className="mb-3 text-xs font-medium text-[#2C4A3E]">
                    Code {appliedCoupon.code} applied (
                    {appliedCoupon.discountType === 'percent'
                      ? `${appliedCoupon.amount}% off`
                      : `${cur}${appliedCoupon.amount} off`}
                    )
                  </p>
                )}

                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#575753]">
                    <dt>Subtotal</dt>
                    <dd className="tabular-nums">
                      {cur}
                      {subtotal}
                    </dd>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#2C4A3E]">
                      <dt>Discount ({appliedCoupon?.code})</dt>
                      <dd className="tabular-nums">
                        −{cur}
                        {discount}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between text-[#575753]">
                    <dt>Express Shipping</dt>
                    <dd className="tabular-nums">
                      {shipping === 0 ? 'Complimentary' : `${cur}${shipping}`}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#E5E5E2] pt-2.5 text-base font-semibold text-[#141413]">
                    <dt>Total</dt>
                    <dd className="tabular-nums">
                      {cur}
                      {total}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="mt-4 min-h-[44px] w-full cursor-pointer bg-[#141413] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2C4A3E]"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </>
        )}

        {step === 'checkout' && (
          <form
            onSubmit={handleCheckoutSubmit}
            className="flex flex-1 flex-col justify-between overflow-y-auto px-6 py-5"
          >
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                  Shipping Details
                </h3>
                <div className="mt-3 space-y-3">
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="block text-xs font-medium text-[#141413]"
                    >
                      Full Name
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="block text-xs font-medium text-[#141413]"
                    >
                      Email Address
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-address"
                      className="block text-xs font-medium text-[#141413]"
                    >
                      Street Address
                    </label>
                    <input
                      id="checkout-address"
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="412 Mercer St, Apt 4B"
                      className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="checkout-city"
                        className="block text-xs font-medium text-[#141413]"
                      >
                        City
                      </label>
                      <input
                        id="checkout-city"
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Portland"
                        className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="checkout-postal"
                        className="block text-xs font-medium text-[#141413]"
                      >
                        Postal Code
                      </label>
                      <input
                        id="checkout-postal"
                        type="text"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="97209"
                        className="mt-1 min-h-[40px] w-full border border-[#E5E5E2] bg-white px-3 text-sm text-[#141413]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E5E5E2] pt-4">
                <h3 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                  Payment Method
                </h3>
                <div
                  className={`mt-3 grid gap-2 ${
                    settings.enableCod ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`min-h-[42px] cursor-pointer border px-3 py-2 text-xs font-medium transition-colors ${
                      paymentMethod === 'card'
                        ? 'border-[#141413] bg-[#141413] text-white'
                        : 'border-[#E5E5E2] bg-white text-[#141413]'
                    }`}
                  >
                    Card Payment
                  </button>
                  {settings.enableCod && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`min-h-[42px] cursor-pointer border px-3 py-2 text-xs font-medium transition-colors ${
                        paymentMethod === 'cod'
                          ? 'border-[#141413] bg-[#141413] text-white'
                          : 'border-[#E5E5E2] bg-white text-[#141413]'
                      }`}
                    >
                      Cash on Delivery
                    </button>
                  )}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[#575753]">
                  {paymentMethod === 'cod'
                    ? `Pay ${cur}${total} in cash or instant transfer upon courier handoff. Free delivery applies above ${cur}${freeThreshold}.`
                    : `Encrypted studio checkout. Your order of ${cur}${total} ships insured within 24 hours.`}
                </p>

                {mobilePayPlugin?.active &&
                  (mobilePayPlugin.settings.bkashNumber ||
                    mobilePayPlugin.settings.nagadNumber) && (
                    <div className="mt-3 border border-[#E5E5E2] bg-[#FAFAFA] p-3 text-xs text-[#141413]">
                      <p className="font-semibold">
                        Mobile Banking (Manual Transfer)
                      </p>
                      {mobilePayPlugin.settings.bkashNumber && (
                        <p className="mt-1 text-[#575753] tabular-nums">
                          bKash: {mobilePayPlugin.settings.bkashNumber}
                        </p>
                      )}
                      {mobilePayPlugin.settings.nagadNumber && (
                        <p className="mt-0.5 text-[#575753] tabular-nums">
                          Nagad: {mobilePayPlugin.settings.nagadNumber}
                        </p>
                      )}
                      {mobilePayPlugin.settings.instructions && (
                        <p className="mt-1 text-[#575753]">
                          {mobilePayPlugin.settings.instructions}
                        </p>
                      )}
                    </div>
                  )}
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700">{formError}</p>
              )}
            </div>

            <div className="mt-6 border-t border-[#E5E5E2] pt-4">
              <div className="mb-3 flex items-center justify-between text-sm font-semibold text-[#141413]">
                <span>Order Total</span>
                <span className="tabular-nums">
                  {cur}
                  {total}
                </span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full cursor-pointer bg-[#141413] px-5 py-3 text-sm font-medium text-white tabular-nums transition-colors hover:bg-[#2C4A3E] disabled:opacity-50"
              >
                {submitting
                  ? 'Placing Order...'
                  : `Place Order — ${cur}${total}`}
              </button>
            </div>
          </form>
        )}

        {step === 'confirmed' && confirmedOrder && (
          <div className="flex flex-1 flex-col justify-between overflow-y-auto px-6 py-6">
            <div>
              <div className="flex items-center gap-2.5 text-[#2C4A3E]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span className="text-xs font-semibold tracking-wider uppercase">
                  Order #{confirmedOrder.id} Confirmed
                </span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-semibold text-[#141413]">
                Preparing your shipment
              </h3>
              <p className="mt-2 text-sm text-[#575753]">
                A receipt has been saved to your Orders archive for{' '}
                <span className="font-medium text-[#141413]">
                  {confirmedOrder.customerName}
                </span>
                .
              </p>

              <div className="mt-6 border-t border-[#E5E5E2] pt-4">
                <h4 className="text-xs font-semibold tracking-wider text-[#575753] uppercase">
                  Items
                </h4>
                <ul className="mt-3 space-y-2 text-sm">
                  {confirmedOrder.items.map((item) => (
                    <li
                      key={`${item.productId}-${item.variantLabel}`}
                      className="flex justify-between gap-2 text-[#141413]"
                    >
                      <span>
                        {item.quantity} × {item.name}{' '}
                        <span className="text-[#575753]">
                          ({item.variantLabel})
                        </span>
                      </span>
                      <span className="font-medium tabular-nums">
                        {cur}
                        {item.unitPrice * item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex justify-between border-t border-[#E5E5E2] pt-3 text-sm font-semibold text-[#141413]">
                  <span>
                    Total (
                    {confirmedOrder.paymentMethod === 'cod'
                      ? 'Cash on Delivery'
                      : 'Paid via Card'}
                    )
                  </span>
                  <span className="tabular-nums">
                    {cur}
                    {confirmedOrder.total}
                  </span>
                </div>

                <div className="mt-5 border border-[#E5E5E2] bg-white p-4 text-xs text-[#575753]">
                  <p className="font-medium text-[#141413]">Delivery Address</p>
                  <p className="mt-1">
                    {confirmedOrder.address}, {confirmedOrder.city}{' '}
                    {confirmedOrder.postalCode}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseDrawer}
              className="mt-6 min-h-[44px] w-full cursor-pointer bg-[#141413] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2C4A3E]"
            >
              Return to Storefront
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
