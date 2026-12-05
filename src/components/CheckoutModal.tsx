import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Home,
  Loader2,
  Lock,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import type {
  CartItem,
  DeliverySlot,
  OrderRecord,
  PaymentMethodType,
} from '../types';
import { formatINR, getCartItemPricing, summarizeCartPricing } from '../utils/scaling';
import { useLanguage } from '../context/LanguageContext';
import { UI_TEXT, localizeDeliverySlot } from '../i18n/translations';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  sourceLabel: string;
  defaultCustomer?: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    pincode?: string;
  };
  onClose: () => void;
  onOrderComplete: (order: OrderRecord) => void;
  onViewOrderHistory: () => void;
}

const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 35;

const DELIVERY_SLOTS: DeliverySlot[] = [
  'Express (Under 20 mins)',
  'Priority Quick (10–14 mins)',
  'Instant Dispatch (15–19 mins)',
];

const UPI_APPS = [
  { id: 'Google Pay', en: 'Google Pay', te: 'గూగుల్ పే' },
  { id: 'PhonePe', en: 'PhonePe', te: 'ఫోన్‌పే' },
  { id: 'Paytm', en: 'Paytm', te: 'పేటీఎం' },
  { id: 'BHIM UPI', en: 'BHIM UPI', te: 'భీమ్ యూపీఐ' },
];
const BANKS = [
  { id: 'HDFC Bank', en: 'HDFC Bank', te: 'హెచ్‌డీఎఫ్‌సీ బ్యాంక్' },
  { id: 'ICICI Bank', en: 'ICICI Bank', te: 'ఐసీఐసీఐ బ్యాంక్' },
  { id: 'State Bank of India', en: 'State Bank of India', te: 'స్టేట్ బ్యాంక్ ఆఫ్ ఇండియా' },
  { id: 'Axis Bank', en: 'Axis Bank', te: 'యాక్సిస్ బ్యాంక్' },
  { id: 'Kotak Mahindra Bank', en: 'Kotak Mahindra Bank', te: 'కోటక్ మహీంద్రా బ్యాంక్' },
  { id: 'Union Bank of India', en: 'Union Bank of India', te: 'యూనియన్ బ్యాంక్ ఆఫ్ ఇండియా' },
];

function detectCardBrand(digits: string): 'Visa' | 'Mastercard' | 'RuPay' | 'Card' {
  if (digits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  return 'Card';
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

function DeliveryTrackerAnimation({
  stage,
  slotLabel,
  city,
  isTelugu,
}: {
  stage: 0 | 1 | 2;
  slotLabel: string;
  city: string;
  isTelugu: boolean;
}) {
  const progressPercent = stage === 0 ? 14 : stage === 1 ? 48 : 78;
  const stages = isTelugu
    ? [
        { label: 'ఆర్డర్ ప్లేస్ అయింది', sub: 'వంటశాలకు చేరింది' },
        { label: 'తాజా ప్యాకింగ్', sub: 'మసాలాలు & సరుకులు సిద్ధం' },
        { label: 'డెలివరీ బయలుదేరింది', sub: 'మీ ఇంటికి వస్తోంది' },
      ]
    : [
        { label: 'Order Placed', sub: 'Sent to kitchen' },
        { label: 'Freshly Packing', sub: 'Spices & produce sealed' },
        { label: 'On the Way', sub: 'Courier heading to you' },
      ];

  return (
    <div className="bg-[#18191D] text-white rounded-2xl p-5 sm:p-6 overflow-hidden space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#F5B971]">
            {isTelugu ? 'లైవ్ డోర్‌స్టెప్ డెలివరీ ట్రాకర్' : 'Live Doorstep Delivery Tracker'}
          </p>
          <p className="text-sm font-semibold text-white mt-0.5">
            {stages[stage].label} · <span className="text-[#D4D6DE] font-normal">{stages[stage].sub}</span>
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-[#E6E8EE]">
          {slotLabel}
        </span>
      </div>

      {/* Animated Road & Delivery Scooter Scene */}
      <div className="relative h-24 rounded-xl bg-gradient-to-b from-[#25272E] via-[#1E2026] to-[#111216] border border-white/10 overflow-hidden px-5 flex items-end pb-4">
        {/* Subtle distant skyline silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 60"
          className="absolute inset-x-0 bottom-7 w-full h-14 text-white/[0.06] pointer-events-none"
          preserveAspectRatio="none"
        >
          <path
            fill="currentColor"
            d="M0,60 L0,35 L25,35 L25,22 L55,22 L55,40 L90,40 L90,15 L125,15 L125,38 L165,38 L165,26 L210,26 L210,42 L260,42 L260,18 L305,18 L305,36 L355,36 L355,24 L405,24 L405,40 L455,40 L455,16 L500,16 L500,34 L550,34 L550,25 L600,25 L600,60 Z"
          />
        </svg>

        {/* Origin Kitchen Pin */}
        <div className="absolute left-4 bottom-7 flex flex-col items-center gap-0.5 text-[10px] text-[#D4D6DE] z-10">
          <div className="w-7 h-7 rounded-full bg-[#A92F14]/25 border border-[#F5B971]/60 flex items-center justify-center text-[#F5B971]">
            <Store className="w-3.5 h-3.5" />
          </div>
          <span>{isTelugu ? 'వంటశాల' : 'Kitchen'}</span>
        </div>

        {/* Destination Home Pin */}
        <div className="absolute right-4 bottom-7 flex flex-col items-center gap-0.5 text-[10px] text-[#D4D6DE] z-10">
          <div
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors duration-500 ${
              stage >= 2
                ? 'bg-[#1E6B43] border-[#6EE7B7] text-white'
                : 'bg-white/10 border-white/25 text-[#D4D6DE]'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
          </div>
          <span className="max-w-[72px] truncate">{city.split(',')[0] || (isTelugu ? 'మీ ఇల్లు' : 'Home')}</span>
        </div>

        {/* Road surface with animated gliding dashes */}
        <div className="absolute inset-x-0 bottom-0 h-6 bg-[#0B0C0F] border-t border-white/10 overflow-hidden flex items-center">
          <div className="flex items-center gap-5 w-[200%] animate-road-dash">
            {Array.from({ length: 28 }).map((_, i) => (
              <span key={i} className="w-4 h-0.5 bg-[#F5B971]/40 rounded-full shrink-0" />
            ))}
          </div>
        </div>

        {/* Scooter riding smoothly along track using compositor transform */}
        <div
          className="absolute bottom-4 left-0 w-full pointer-events-none transition-transform duration-1000 ease-out z-20"
          style={{ transform: `translateX(${progressPercent}%)` }}
        >
          <div className="relative -ml-7 inline-flex items-end animate-scooter-bounce">
            {/* Motion wind / exhaust puffs */}
            <span className="absolute -left-4 bottom-2.5 w-2.5 h-2.5 rounded-full bg-white/30 animate-puff" />
            <span
              className="absolute -left-7 bottom-3 w-2 h-2 rounded-full bg-white/20 animate-puff"
              style={{ animationDelay: '0.35s' }}
            />

            {/* Custom crisp SVG Delivery Scooter with insulated food box */}
            <svg width="56" height="40" viewBox="0 0 64 46" fill="none" aria-hidden="true">
              {/* Insulated Delivery Box */}
              <rect x="6" y="13" width="18" height="14" rx="3" fill="#A92F14" stroke="#F5B971" strokeWidth="1.5" />
              <path d="M11 20h8" stroke="#FFF" strokeWidth="1.5" strokeLinecap="round" />
              {/* Rider helmet & torso */}
              <circle cx="34" cy="9" r="5" fill="#F5B971" />
              <path d="M37 8h3v3h-3z" fill="#18191D" />
              <path d="M29 25 L32 15 L40 17 L44 21" stroke="#F8F8FA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              {/* Scooter chassis */}
              <path d="M14 31 H42 L48 19 H53" stroke="#E6E8EE" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 27 H36 L41 34 H19 Z" fill="#A92F14" />
              {/* Headlight beam */}
              <path d="M53 20 L63 17 L63 24 Z" fill="#FBD38D" fillOpacity="0.45" />
              {/* Wheels */}
              <circle cx="18" cy="36" r="6" fill="#18191D" stroke="#F8F8FA" strokeWidth="2.2" />
              <circle cx="18" cy="36" r="2" fill="#F5B971" />
              <circle cx="48" cy="36" r="6" fill="#18191D" stroke="#F8F8FA" strokeWidth="2.2" />
              <circle cx="48" cy="36" r="2" fill="#F5B971" />
            </svg>
          </div>
        </div>
      </div>

      {/* 3-Step Delivery Milestone Bar */}
      <div className="grid grid-cols-3 gap-2">
        {stages.map((st, idx) => {
          const reached = stage >= idx;
          return (
            <div
              key={st.label}
              className={`rounded-xl px-3 py-2.5 border transition-colors duration-300 ${
                reached
                  ? 'bg-white/10 border-[#F5B971]/40 text-white'
                  : 'bg-white/[0.03] border-white/10 text-[#9FA4B2]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                {reached ? (
                  <PackageCheck className="w-3.5 h-3.5 text-[#6EE7B7] shrink-0" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0" />
                )}
                <span className="truncate">{st.label}</span>
              </div>
              <p className="text-[11px] text-[#D4D6DE] mt-0.5 truncate">{st.sub}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CheckoutModal({
  open,
  items,
  sourceLabel,
  defaultCustomer,
  onClose,
  onOrderComplete,
  onViewOrderHistory,
}: CheckoutModalProps) {
  const { lang, isTelugu } = useLanguage();
  const t = UI_TEXT[lang];

  const [step, setStep] = useState<'address' | 'payment' | 'processing' | 'confirmed'>('address');
  const [processingMessage, setProcessingMessage] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [deliveryStage, setDeliveryStage] = useState<0 | 1 | 2>(0);
  const [error, setError] = useState<string | null>(null);

  // Customer delivery fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Hyderabad, Telangana');
  const [pincode, setPincode] = useState('500081');
  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>('Express (Under 20 mins)');

  // Payment fields
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('upi');
  const [upiApp, setUpiApp] = useState('Google Pay');
  const [upiId, setUpiId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');

  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  const wasOpenRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearPendingTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  // Reset modal flow ONLY when transitioning from closed -> open
  // (never when defaultCustomer object identity changes after onOrderComplete!)
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      clearPendingTimers();
      setStep('address');
      setError(null);
      setConfirmedOrder(null);
      setDeliveryStage(0);
      setUpiVerified(false);
    }
    if (!open && wasOpenRef.current) {
      clearPendingTimers();
    }
    wasOpenRef.current = open;
  }, [open]);

  // Pre-fill empty customer inputs when profile details are available (without resetting step)
  useEffect(() => {
    if (!open || !defaultCustomer) return;
    if (defaultCustomer.name && !name) setName(defaultCustomer.name);
    if (defaultCustomer.phone && !phone) setPhone(defaultCustomer.phone);
    if (defaultCustomer.address && !address) setAddress(defaultCustomer.address);
    if (defaultCustomer.city && city === 'Hyderabad, Telangana') setCity(defaultCustomer.city);
    if (defaultCustomer.pincode && pincode === '500081') setPincode(defaultCustomer.pincode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultCustomer]);

  // Animate doorstep delivery stages after order confirmation
  useEffect(() => {
    if (step !== 'confirmed') return;
    setDeliveryStage(0);
    const t1 = window.setTimeout(() => setDeliveryStage(1), 1100);
    const t2 = window.setTimeout(() => setDeliveryStage(2), 2600);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [step]);

  useEffect(() => () => clearPendingTimers(), []);

  if (!open) return null;

  const { originalSubtotal, finalSubtotal: subtotal, totalSavings } = summarizeCartPricing(items);
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryFee + tax;

  const cardDigits = cardNumber.replace(/\D/g, '');
  const cardBrand = detectCardBrand(cardDigits);

  const validateAddressAndContinue = () => {
    setError(null);
    if (name.trim().length < 2) {
      setError(
        isTelugu
          ? 'దయచేసి స్వీకర్త పూర్తి పేరు నమోదు చేయండి.'
          : 'Please enter the recipient’s full name.'
      );
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError(
        isTelugu
          ? 'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.'
          : 'Please enter a valid 10-digit mobile number for delivery updates.'
      );
      return;
    }
    if (address.trim().length < 6) {
      setError(
        isTelugu
          ? 'దయచేసి ఇంటి/ఫ్లాట్ నంబర్ మరియు వీధి చిరునామా నమోదు చేయండి.'
          : 'Please enter your house/flat number and street address.'
      );
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setError(
        isTelugu
          ? 'దయచేసి సరైన 6 అంకెల పిన్ కోడ్ నమోదు చేయండి.'
          : 'Please enter a valid 6-digit PIN code.'
      );
      return;
    }
    if (!cardName.trim()) {
      setCardName(name.trim());
    }
    setStep('payment');
  };

  const handleVerifyUpi = () => {
    setError(null);
    const trimmed = upiId.trim();
    if (!/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(trimmed)) {
      setError(
        isTelugu
          ? 'దయచేసి సరైన యూపీఐ ఐడీ నమోదు చేయండి (ఉదా: yourname@okaxis లేదా 9876543210@ybl).'
          : 'Please enter a valid UPI ID (for example, yourname@okaxis or 9876543210@ybl).'
      );
      setUpiVerified(false);
      return;
    }
    setUpiVerified(true);
  };

  const handleCompletePayment = () => {
    setError(null);

    let paymentSummary = '';

    if (paymentMethod === 'upi') {
      const trimmed = upiId.trim();
      if (!/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(trimmed)) {
        setError(
          isTelugu
            ? 'దయచేసి సరైన యూపీఐ ఐడీ నమోదు చేయండి (ఉదా: name@okhdfcbank లేదా phone@ybl).'
            : 'Please enter a valid UPI ID (such as name@okhdfcbank or phone@ybl).'
        );
        return;
      }
      const upiDisplay = UPI_APPS.find((a) => a.id === upiApp)?.[isTelugu ? 'te' : 'en'] ?? upiApp;
      paymentSummary = isTelugu
        ? `${upiDisplay} ద్వారా చెల్లింపు (${trimmed})`
        : `Paid via ${upiApp} (${trimmed})`;
    } else if (paymentMethod === 'card') {
      if (cardDigits.length < 16) {
        setError(
          isTelugu
            ? 'దయచేసి పూర్తి 16 అంకెల క్రెడిట్ లేదా డెబిట్ కార్డు నంబర్ నమోదు చేయండి.'
            : 'Please enter a complete 16-digit credit or debit card number.'
        );
        return;
      }
      const [mmStr, yyStr] = cardExpiry.split('/');
      const mm = Number(mmStr);
      if (!mmStr || !yyStr || mm < 1 || mm > 12 || yyStr.length !== 2) {
        setError(
          isTelugu
            ? 'దయచేసి సరైన కార్డు గడువు తేదీని MM/YY రూపంలో నమోదు చేయండి.'
            : 'Please enter a valid card expiry date in MM/YY format.'
        );
        return;
      }
      if (cardCvv.replace(/\D/g, '').length < 3) {
        setError(
          isTelugu
            ? 'దయచేసి 3 అంకెల సీవీవీ కోడ్ నమోదు చేయండి.'
            : 'Please enter the 3-digit CVV security code.'
        );
        return;
      }
      if (cardName.trim().length < 2) {
        setError(
          isTelugu
            ? 'దయచేసి కార్డుపై ముద్రించిన పేరు నమోదు చేయండి.'
            : 'Please enter the name printed on the card.'
        );
        return;
      }
      paymentSummary = isTelugu
        ? `కార్డు ద్వారా చెల్లింపు •••• ${cardDigits.slice(-4)}`
        : `Paid via ${cardBrand} •••• ${cardDigits.slice(-4)}`;
    } else if (paymentMethod === 'netbanking') {
      const bankDisplay =
        BANKS.find((b) => b.id === selectedBank)?.[isTelugu ? 'te' : 'en'] ?? selectedBank;
      paymentSummary = isTelugu
        ? `${bankDisplay} నెట్ బ్యాంకింగ్ ద్వారా చెల్లింపు`
        : `Paid via ${selectedBank} Net Banking`;
    } else {
      paymentSummary = isTelugu
        ? 'క్యాష్ / యూపీఐ ఆన్ డెలివరీ (నగదు)'
        : 'Cash / UPI on Delivery (COD)';
    }

    setStep('processing');
    setProcessingMessage(
      paymentMethod === 'cod'
        ? isTelugu
          ? 'మీ COD ఆర్డర్‌ను వంటశాలలో నిర్ధారిస్తున్నాము…'
          : 'Placing your Cash on Delivery order…'
        : isTelugu
        ? 'మీ చెల్లింపును సురక్షితంగా నిర్ధారిస్తున్నాము…'
        : 'Authorizing payment securely with your bank…'
    );

    clearPendingTimers();
    const timer1 = window.setTimeout(() => {
      setProcessingMessage(
        isTelugu
          ? 'తాజా సరుకులు ప్యాక్ చేసి డెలివరీ పార్టనర్‌ను కేటాయిస్తున్నాము…'
          : 'Packing fresh items & assigning doorstep courier…'
      );
    }, 650);

    const timer2 = window.setTimeout(() => {
      const orderNum = Math.floor(100000 + Math.random() * 900000);
      const txnNum = Math.floor(1000000000 + Math.random() * 9000000000);
      const newOrder: OrderRecord = {
        orderId: `RE-${orderNum}`,
        transactionRef:
          paymentMethod === 'cod' ? `COD${txnNum.toString().slice(0, 8)}` : `TXN${txnNum}`,
        createdAt: new Date().toISOString(),
        items: items.map((i) => ({ ...i })),
        subtotal,
        deliveryFee,
        tax,
        total,
        paymentMethod,
        paymentSummary,
        deliverySlot,
        customer: {
          name: name.trim(),
          phone: phone.replace(/\D/g, ''),
          address: address.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
        },
        status:
          paymentMethod === 'cod'
            ? isTelugu
              ? 'ఆర్డర్ ప్లేస్ అయింది — డెలివరీ వద్ద చెల్లించండి'
              : 'Order Placed — Pay on Delivery'
            : isTelugu
            ? 'ఆర్డర్ ప్లేస్ అయింది — వంటశాలలో వస్తువులు సిద్ధం అవుతున్నాయి'
            : 'Order Placed — Kitchen Preparing Items',
      };

      setConfirmedOrder(newOrder);
      setStep('confirmed');
      onOrderComplete(newOrder);
    }, 1300);

    timersRef.current = [timer1, timer2];
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Doorstep checkout"
    >
      <div className="bg-white border border-[#E4E5EA] rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-[#E4E5EA] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#18191D]">
              {step === 'confirmed'
                ? isTelugu
                  ? 'ఆర్డర్ ప్లేస్ చేయబడింది!'
                  : 'Order Placed!'
                : t.doorstepCheckoutTitle}
            </h2>
            <p className="text-xs text-[#5B5E68] mt-0.5">{sourceLabel}</p>
          </div>
          {step !== 'processing' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="p-2 rounded-lg text-[#5B5E68] hover:text-[#18191D] hover:bg-[#F1F2F6] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step Indicator */}
        {(step === 'address' || step === 'payment') && (
          <div className="px-6 py-3 bg-[#F8F8FA] border-b border-[#E4E5EA] flex items-center gap-6 text-xs">
            <div
              className={`flex items-center gap-2 font-semibold ${
                step === 'address' ? 'text-[#A92F14]' : 'text-[#1E6B43]'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-current/15 flex items-center justify-center font-mono text-[11px]">
                {step === 'payment' ? <Check className="w-3 h-3" /> : '1'}
              </span>
              <span>{t.deliveryAddressStep}</span>
            </div>
            <span className="text-[#D1D3DC]">—</span>
            <div
              className={`flex items-center gap-2 font-semibold ${
                step === 'payment' ? 'text-[#A92F14]' : 'text-[#6E727E]'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-current/15 flex items-center justify-center font-mono text-[11px]">
                2
              </span>
              <span>{t.paymentConfirmStep}</span>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* STEP 1: ADDRESS */}
          {step === 'address' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#18191D]">
                  <MapPin className="w-4 h-4 text-[#A92F14]" />
                  <span>{t.deliveryDetails}</span>
                </div>

                {error && (
                  <p className="text-xs text-[#A92F14] bg-[#A92F14]/8 border border-[#A92F14]/25 rounded-lg px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                      {t.fullNameLabel}
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isTelugu ? 'ఉదా: లక్ష్మీ నారాయణ' : 'e.g. Lakshmi Narayana'}
                      className="w-full px-3 py-2.5 text-sm bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                      {t.mobileNumberLabel}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/[^\d\s+-]/g, '').slice(0, 12))
                      }
                      placeholder={isTelugu ? '10 అంకెల మొబైల్ నంబర్' : '10-digit mobile'}
                      className="w-full px-3 py-2.5 text-sm font-mono bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                    {t.flatAddressLabel}
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={
                      isTelugu
                        ? 'ఉదా: ఫ్లాట్ 402, జూబ్లీ రెసిడెన్సీ, రోడ్ నం. 12'
                        : 'e.g. Flat 402, Jubilee Residency, Road No. 12'
                    }
                    className="w-full px-3 py-2.5 text-sm bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                      {t.cityStateLabel}
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                      {t.pinCodeLabel}
                    </label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="500081"
                      className="w-full px-3 py-2.5 text-sm font-mono bg-[#F8F8FA] border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <label className="block text-xs font-medium text-[#5B5E68]">
                    {t.selectDeliveryWindow}
                  </label>
                  <div className="space-y-2">
                    {DELIVERY_SLOTS.map((slot) => (
                      <label
                        key={slot}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                          deliverySlot === slot
                            ? 'border-[#A92F14] bg-[#F8F8FA]'
                            : 'border-[#E4E5EA] hover:bg-[#F8F8FA]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="deliverySlot"
                            checked={deliverySlot === slot}
                            onChange={() => setDeliverySlot(slot)}
                            className="accent-[#A92F14]"
                          />
                          <span className="text-xs font-medium text-[#18191D]">
                            {localizeDeliverySlot(slot, lang)}
                          </span>
                        </div>
                        <Truck className="w-3.5 h-3.5 text-[#5B5E68]" />
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Order Summary Card */}
              <div className="lg:col-span-5 bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#18191D]">
                    {t.orderSummary} ({items.reduce((s, i) => s + i.quantity, 0)} {t.itemsWord})
                  </h3>
                  <ul className="space-y-2 max-h-52 overflow-y-auto pr-1 text-xs">
                    {items.map((item) => {
                      const p = getCartItemPricing(item.unitPrice, item.quantity);
                      return (
                        <li key={item.key} className="flex justify-between gap-2">
                          <span className="text-[#18191D] truncate">
                            {item.quantity} × {item.name}
                            {p.discountPercent > 0 && (
                              <span className="ml-1 text-[10px] font-semibold text-[#1E6B43]">
                                ({p.discountPercent}% {isTelugu ? 'ఆదా' : 'off'})
                              </span>
                            )}
                          </span>
                          <span className="font-mono tabular-nums text-[#18191D] shrink-0">
                            {p.savings > 0 && (
                              <span className="text-[#6E727E] line-through mr-1">
                                {formatINR(p.originalLineTotal)}
                              </span>
                            )}
                            {formatINR(p.finalLineTotal)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-[#E4E5EA] text-xs">
                  <div className="flex justify-between text-[#5B5E68]">
                    <span>{t.subtotalWord}</span>
                    <span className="font-mono tabular-nums text-[#18191D]">
                      {formatINR(originalSubtotal)}
                    </span>
                  </div>
                  {totalSavings > 0 && (
                    <div className="flex justify-between text-[#1E6B43] font-medium">
                      <span>{t.bulkOfferSavings}</span>
                      <span className="font-mono tabular-nums">-{formatINR(totalSavings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5B5E68]">
                    <span>{t.deliveryWord}</span>
                    <span className="font-mono tabular-nums text-[#1E6B43] font-medium">
                      {deliveryFee === 0 ? t.freeWord : formatINR(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5B5E68]">
                    <span>{t.estimatedGst}</span>
                    <span className="font-mono tabular-nums text-[#18191D]">
                      {formatINR(tax)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#18191D] pt-2 border-t border-[#E4E5EA]">
                    <span>{t.totalWord}</span>
                    <span className="font-mono tabular-nums">{formatINR(total)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PAYMENT */}
          {step === 'payment' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-5">
                {error && (
                  <p className="text-xs text-[#A92F14] bg-[#A92F14]/8 border border-[#A92F14]/25 rounded-lg px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                {/* Payment Method Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'upi', label: isTelugu ? 'యూపీఐ' : 'UPI', icon: Smartphone },
                      { id: 'card', label: isTelugu ? 'కార్డు' : 'Card', icon: CreditCard },
                      { id: 'netbanking', label: isTelugu ? 'నెట్ బ్యాంకింగ్' : 'Net Banking', icon: Building2 },
                      { id: 'cod', label: isTelugu ? 'నగదు / డెలివరీ' : 'Cash / COD', icon: Wallet },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(m.id);
                          setError(null);
                        }}
                        className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#A92F14] bg-[#A92F14]/6 text-[#A92F14]'
                            : 'border-[#E4E5EA] bg-white text-[#5B5E68] hover:text-[#18191D]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="whitespace-nowrap">{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* UPI Payment Form */}
                {paymentMethod === 'upi' && (
                  <div className="bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-5 space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-[#18191D] mb-2">
                        {t.chooseUpiApp}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {UPI_APPS.map((app) => (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => setUpiApp(app.id)}
                            className={`py-2 px-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                              upiApp === app.id
                                ? 'bg-[#18191D] text-white border-[#18191D]'
                                : 'bg-white text-[#18191D] border-[#E4E5EA] hover:bg-[#F1F2F6]'
                            }`}
                          >
                            {isTelugu ? app.te : app.en}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                        {t.enterUpiId}
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => {
                            setUpiId(e.target.value);
                            setUpiVerified(false);
                          }}
                          placeholder={isTelugu ? 'మీపేరు@okhdfcbank' : 'yourname@okhdfcbank'}
                          className="flex-1 px-3 py-2.5 text-sm font-mono bg-white border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14]"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyUpi}
                          className="px-4 py-2 text-xs font-semibold text-[#18191D] bg-white border border-[#E4E5EA] hover:bg-[#F1F2F6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {t.verifyId}
                        </button>
                      </div>
                      {upiVerified && (
                        <p className="text-xs text-[#1E6B43] font-medium mt-1.5 inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {t.upiVerifiedMsg}{' '}
                            {UPI_APPS.find((a) => a.id === upiApp)?.[isTelugu ? 'te' : 'en'] ??
                              upiApp}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Credit / Debit Card Form */}
                {paymentMethod === 'card' && (
                  <div className="bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-5 space-y-3.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-[#5B5E68]">
                          {t.cardNumberLabel}
                        </label>
                        {cardDigits.length > 0 && (
                          <span className="font-mono text-[11px] font-semibold text-[#18191D]">
                            {cardBrand}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        placeholder="4532 8910 2234 5678"
                        className="w-full px-3 py-2.5 text-sm font-mono tracking-wider bg-white border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                          {t.expiryDateLabel}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                          placeholder={isTelugu ? 'నెల/సం.' : 'MM/YY'}
                          className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                          {isTelugu ? 'సీవీవీ' : 'CVV'}
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) =>
                            setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                          placeholder="•••"
                          className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5B5E68] mb-1">
                        {t.nameOnCardLabel}
                      </label>
                      <input
                        type="text"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder={isTelugu ? 'కార్డుపై ఉన్న పూర్తి పేరు' : 'Full name printed on card'}
                        className="w-full px-3 py-2.5 text-sm bg-white border border-[#E4E5EA] rounded-lg focus:outline-none focus:border-[#A92F14]"
                      />
                    </div>
                  </div>
                )}

                {/* Net Banking Selector */}
                {paymentMethod === 'netbanking' && (
                  <div className="bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-5 space-y-3">
                    <p className="text-xs font-semibold text-[#18191D]">{t.selectYourBank}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {BANKS.map((bank) => (
                        <label
                          key={bank.id}
                          className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                            selectedBank === bank.id
                              ? 'bg-white border-[#A92F14]'
                              : 'bg-white/60 border-[#E4E5EA] hover:bg-white'
                          }`}
                        >
                          <input
                            type="radio"
                            name="bank"
                            checked={selectedBank === bank.id}
                            onChange={() => setSelectedBank(bank.id)}
                            className="accent-[#A92F14]"
                          />
                          <span className="text-xs font-medium text-[#18191D]">
                            {isTelugu ? bank.te : bank.en}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Cash on Delivery */}
                {paymentMethod === 'cod' && (
                  <div className="bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-5 space-y-2 text-xs text-[#5B5E68]">
                    <p className="text-sm font-semibold text-[#18191D]">{t.payAtDoorstep}</p>
                    <p className="leading-relaxed">
                      {t.codNote1}{' '}
                      <strong className="font-mono text-[#18191D]">{formatINR(total)}</strong>{' '}
                      {t.codNote2}
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 text-[11px] text-[#5B5E68]">
                  <Lock className="w-3.5 h-3.5 text-[#1E6B43]" />
                  <span>
                    {isTelugu
                      ? '256-బిట్ ఎన్‌క్రిప్టెడ్ చెక్‌అవుట్ · తక్షణ వంటశాల పంపిణీ (20 నిమి. లోపు)'
                      : '256-bit TLS encrypted checkout · Instant kitchen dispatch (under 20 mins)'}
                  </span>
                </div>
              </div>

              {/* Delivery & Amount Summary Sidebar */}
              <div className="lg:col-span-5 bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-5 space-y-4">
                <div className="space-y-1 text-xs pb-3 border-b border-[#E4E5EA]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#18191D]">{t.deliveringTo}</span>
                    <button
                      type="button"
                      onClick={() => setStep('address')}
                      className="text-[#A92F14] hover:underline font-medium cursor-pointer"
                    >
                      {t.editWord}
                    </button>
                  </div>
                  <p className="text-[#18191D] font-medium">{name}</p>
                  <p className="text-[#5B5E68]">
                    {address}, {city} – {pincode}
                  </p>
                  <p className="text-[#5B5E68] font-mono">+91 {phone.replace(/\D/g, '')}</p>
                  <p className="text-[#1E6B43] font-medium pt-1">
                    {localizeDeliverySlot(deliverySlot, lang)}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#5B5E68]">
                    <span>
                      {t.itemsWord} ({items.reduce((s, i) => s + i.quantity, 0)})
                    </span>
                    <span className="font-mono tabular-nums text-[#18191D]">
                      {formatINR(originalSubtotal)}
                    </span>
                  </div>
                  {totalSavings > 0 && (
                    <div className="flex justify-between text-[#1E6B43] font-medium">
                      <span>{t.bulkOfferSavings}</span>
                      <span className="font-mono tabular-nums">-{formatINR(totalSavings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5B5E68]">
                    <span>{t.deliveryWord}</span>
                    <span className="font-mono tabular-nums text-[#1E6B43] font-medium">
                      {deliveryFee === 0 ? t.freeWord : formatINR(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5B5E68]">
                    <span>{t.estimatedGst}</span>
                    <span className="font-mono tabular-nums text-[#18191D]">
                      {formatINR(tax)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#18191D] pt-2.5 border-t border-[#E4E5EA]">
                    <span>{t.amountPayable}</span>
                    <span className="font-mono tabular-nums">{formatINR(total)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: AUTHORIZATION PROCESSING */}
          {step === 'processing' && (
            <div className="py-16 text-center space-y-4">
              <Loader2 className="w-10 h-10 text-[#A92F14] animate-spin mx-auto" />
              <h3 className="font-display text-2xl font-semibold text-[#18191D]">
                {processingMessage}
              </h3>
              <p className="text-sm text-[#5B5E68] max-w-sm mx-auto">{t.doNotCloseWindow}</p>
            </div>
          )}

          {/* STEP 4: ORDER PLACED + ANIMATED DOORSTEP DELIVERY TRACKER */}
          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-5">
              {/* Prominent Order Placed Confirmation Banner */}
              <div className="bg-[#ECF6F0] border border-[#1E6B43]/25 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-confirm-pop">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-full bg-[#1E6B43] text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#1E6B43]">
                      {confirmedOrder.paymentMethod === 'cod'
                        ? isTelugu
                          ? 'ఆర్డర్ ప్లేస్ చేయబడింది · క్యాష్ ఆన్ డెలివరీ'
                          : 'Order Placed · Cash on Delivery'
                        : isTelugu
                        ? 'ఆర్డర్ ప్లేస్ చేయబడింది · చెల్లింపు పూర్తయింది'
                        : 'Order Placed · Payment Confirmed'}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-[#18191D] mt-0.5">
                      {isTelugu
                        ? `ఆర్డర్ ప్లేస్ అయింది, ${confirmedOrder.customer.name}!`
                        : `Order Placed, ${confirmedOrder.customer.name}!`}
                    </h3>
                    <p className="text-xs text-[#5B5E68] mt-1">
                      {t.scheduledArrival}{' '}
                      <strong className="text-[#18191D]">
                        {localizeDeliverySlot(confirmedOrder.deliverySlot, lang)}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right font-mono tabular-nums text-xs space-y-0.5 shrink-0">
                  <p className="text-[#5B5E68]">{t.orderIdLabel}</p>
                  <p className="text-base font-semibold text-[#18191D]">
                    {confirmedOrder.orderId}
                  </p>
                  <p className="text-[11px] text-[#5B5E68]">
                    {isTelugu ? 'రెఫ్:' : 'Ref:'} {confirmedOrder.transactionRef}
                  </p>
                </div>
              </div>

              {/* Animated Doorstep Delivery Scooter Tracker */}
              <DeliveryTrackerAnimation
                stage={deliveryStage}
                slotLabel={localizeDeliverySlot(confirmedOrder.deliverySlot, lang)}
                city={confirmedOrder.customer.city}
                isTelugu={isTelugu}
              />

              {/* Itemized Receipt & Delivery Info */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-xs">
                <div className="md:col-span-7 bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-4 space-y-2.5">
                  <p className="font-semibold text-[#18191D] text-sm">{t.itemsConfirmed}</p>
                  <ul className="divide-y divide-[#E4E5EA]">
                    {confirmedOrder.items.map((item) => {
                      const p = getCartItemPricing(item.unitPrice, item.quantity);
                      return (
                        <li key={item.key} className="py-2 flex justify-between gap-2">
                          <div>
                            <p className="font-medium text-[#18191D]">
                              {item.quantity} × {item.name}
                              {p.discountPercent > 0 && (
                                <span className="ml-1.5 text-[11px] text-[#1E6B43] font-semibold">
                                  ({p.discountPercent}% {isTelugu ? 'ఆదా' : 'off'})
                                </span>
                              )}
                            </p>
                            <p className="text-[#5B5E68]">{item.subtitle}</p>
                          </div>
                          <span className="font-mono tabular-nums font-semibold text-[#18191D] shrink-0">
                            {p.savings > 0 && (
                              <span className="text-[#6E727E] font-normal line-through mr-1.5">
                                {formatINR(p.originalLineTotal)}
                              </span>
                            )}
                            {formatINR(p.finalLineTotal)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="md:col-span-5 bg-[#F8F8FA] border border-[#E4E5EA] rounded-xl p-4 space-y-3">
                  <div>
                    <p className="font-semibold text-[#18191D] mb-1">{t.deliveryAddressStep}</p>
                    <p className="text-[#5B5E68] leading-relaxed">
                      {confirmedOrder.customer.address}, {confirmedOrder.customer.city} –{' '}
                      {confirmedOrder.customer.pincode}
                    </p>
                    <p className="text-[#5B5E68] font-mono mt-0.5">
                      +91 {confirmedOrder.customer.phone}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E4E5EA] space-y-1">
                    <p className="font-semibold text-[#18191D] inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#1E6B43]" />
                      <span>{confirmedOrder.paymentSummary}</span>
                    </p>
                    <div className="flex justify-between pt-2 text-sm font-semibold text-[#18191D]">
                      <span>
                        {confirmedOrder.paymentMethod === 'cod'
                          ? isTelugu
                            ? 'డెలివరీ వద్ద చెల్లించాల్సినది'
                            : 'Pay on Delivery'
                          : t.totalPaid}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatINR(confirmedOrder.total)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        {step !== 'processing' && (
          <div className="px-6 py-4 border-t border-[#E4E5EA] bg-white flex items-center justify-between gap-3">
            {step === 'address' && (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-[#5B5E68] hover:text-[#18191D] cursor-pointer"
                >
                  {t.cancelWord}
                </button>
                <button
                  type="button"
                  onClick={validateAddressAndContinue}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-xl transition-colors cursor-pointer"
                >
                  {t.continueToPayment}
                </button>
              </>
            )}

            {step === 'payment' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep('address');
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-[#5B5E68] hover:text-[#18191D] cursor-pointer"
                >
                  {t.backToAddress}
                </button>
                <button
                  type="button"
                  onClick={handleCompletePayment}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-xl transition-colors cursor-pointer"
                >
                  {paymentMethod === 'cod'
                    ? `${t.placeOrder} · ${formatINR(total)}`
                    : `${t.payWord} ${formatINR(total)}`}
                </button>
              </>
            )}

            {step === 'confirmed' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOrderHistory();
                  }}
                  className="px-4 py-2.5 text-sm font-semibold text-[#18191D] bg-[#F1F2F6] hover:bg-[#E4E5EA] rounded-xl transition-colors cursor-pointer"
                >
                  {t.viewOrderHistory}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-xl transition-colors cursor-pointer"
                >
                  {t.continueCooking}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
