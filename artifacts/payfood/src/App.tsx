import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import {
  getGetWalletQueryKey,
  getGetOwnerStatusQueryKey,
  getListOwnerPromotionsQueryKey,
  getListPromotionsQueryKey,
  useCreateOwnerPromotion,
  useGetOwnerStatus,
  useGetWallet,
  useListOwnerPromotions,
  useListPromotions,
  useUpdateOwnerPromotion,
} from '@workspace/api-client-react';
import type { Promotion, PromotionInput, PromotionPlacement } from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import {
  ArrowDownLeft, ArrowRight, Check, ChevronRight, CircleHelp, Clock3, CreditCard,
  LocateFixed, MapPin, Minus, Plus, ShieldCheck, Wallet, X,
} from 'lucide-react';
import {
  Route,
  Switch,
  Link,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: '#14583d',
    colorForeground: '#193e2f',
    colorMutedForeground: '#758477',
    colorDanger: '#b44836',
    colorBackground: '#fffef9',
    colorInput: '#fbfaf5',
    colorInputForeground: '#244432',
    colorNeutral: '#193e2f',
    fontFamily: 'DM Sans, sans-serif',
    borderRadius: '0.8rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#fffef9] rounded-2xl w-full max-w-[440px] overflow-hidden border border-[#ebe7dc] shadow-[0_18px_55px_rgba(24,54,36,0.08)]',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#193e2f] font-bold',
    headerSubtitle: 'text-[#758477]',
    socialButtonsBlockButtonText: 'text-[#244432] font-semibold',
    formFieldLabel: 'text-[#536658] font-semibold',
    footerActionLink: 'text-[#14583d] font-semibold',
    footerActionText: 'text-[#758477]',
    dividerText: 'text-[#758477]',
    identityPreviewEditButton: 'text-[#14583d]',
    formFieldSuccessText: 'text-[#28734d]',
    alertText: 'text-[#7e392d]',
    logoBox: 'rounded-xl',
    logoImage: 'h-9',
    socialButtonsBlockButton: 'border-[#e7e4da] bg-[#fbfaf5]',
    formButtonPrimary: 'bg-[#14583d] hover:bg-[#1c694a] text-white',
    formFieldInput: 'border-[#e0ded3] bg-[#fbfaf5] text-[#244432]',
    footerAction: 'text-[#758477]',
    dividerLine: 'bg-[#e7e4da]',
    alert: 'border-[#e8c8bf] bg-[#fff4ef]',
    otpCodeFieldInput: 'border-[#e0ded3] bg-[#fbfaf5] text-[#244432]',
    formFieldRow: 'text-[#536658]',
    main: 'text-[#193e2f]',
  },
};

type Service = 'ride' | 'food' | 'delivery';
type ParcelSize = 'small' | 'medium' | 'large';
type MenuItem = { id: string; name: string; detail: string; price: number; emoji: string };
const parcelSizeLabels: Record<ParcelSize, string> = {
  small: 'Small · up to 2 kg',
  medium: 'Medium · up to 10 kg',
  large: 'Large · up to 20 kg',
};
const menuItems: MenuItem[] = [
  { id: 'nasi-lemak', name: 'Nasi Lemak Ayam', detail: 'Coconut rice · sambal · crispy chicken', price: 16.9, emoji: '🍗' },
  { id: 'laksa', name: 'Curry Laksa', detail: 'Rich coconut broth · fresh herbs', price: 14.5, emoji: '🍜' },
  { id: 'roti', name: 'Roti Canai Set', detail: 'Two flaky roti · dhal & curry', price: 8.9, emoji: '🥘' },
];
const money = (value: number) => `RM ${value.toFixed(2)}`;

function Home() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const { data: promotions, isLoading: promotionsLoading, isError: promotionsError, refetch: refetchPromotions } = useListPromotions();
  const { data: ownerStatus } = useGetOwnerStatus({
    query: { enabled: !!user, queryKey: getGetOwnerStatusQueryKey() },
  });
  const walletQuery = useGetWallet({
    query: {
      enabled: !!user,
      queryKey: [...getGetWalletQueryKey(), user?.id ?? ''],
    },
  });
  const walletBalance = walletQuery.data?.balance ?? 0;
  const todayMalaysia = useMemo(
    () =>
      new Intl.DateTimeFormat('en-MY', {
        day: 'numeric',
        month: 'numeric',
        year: '2-digit',
        timeZone: 'Asia/Kuala_Lumpur',
      }).format(new Date()),
    [],
  );
  const [service, setService] = useState<Service | null>(null);
  const [ridePickup, setRidePickup] = useState('KLCC, Kuala Lumpur');
  const [rideDestination, setRideDestination] = useState('');
  const [rideType, setRideType] = useState<'PayRide Saver' | 'PayRide Plus'>('PayRide Saver');
  const [stops, setStops] = useState(['']);
  const [parcelSize, setParcelSize] = useState<ParcelSize>('small');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState('');
  const [promoMessage, setPromoMessage] = useState('');
  const [promoError, setPromoError] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastActivity, setLastActivity] = useState('Lunch at Village Park');
  const [toast, setToast] = useState('');

  const foodTotal = useMemo(
    () => menuItems.reduce((total, item) => total + item.price * (quantities[item.id] || 0), 0),
    [quantities],
  );
  const appliedPromotion = promotions?.find(
    (promotion) =>
      promotion.isActive &&
      promotion.code === appliedPromoCode &&
      (promotion.placement === 'code' || promotion.placement === 'both'),
  );
  const minimumOrderMet =
    !!appliedPromotion && foodTotal >= (appliedPromotion.minimumOrder ?? 0);
  const promoDiscount = minimumOrderMet
    ? Math.min(appliedPromotion.discountAmount, foodTotal)
    : 0;
  const foodPayable = Math.max(0, foodTotal - promoDiscount);
  const promoFeedback = appliedPromotion
    ? minimumOrderMet
      ? `${appliedPromotion.code} applied · ${money(promoDiscount)} off`
      : `Add ${money((appliedPromotion.minimumOrder ?? 0) - foodTotal)} more to use ${appliedPromotion.code}`
    : promoMessage;
  const rideFare = rideType === 'PayRide Saver' ? 18.4 : 26.8;
  const deliveryFare = 10.5 + Math.max(0, stops.filter((stop) => stop.trim()).length - 1) * 4;
  const serviceTotal =
    service === 'ride' ? rideFare
      : service === 'food' ? foodPayable
        : service === 'delivery' ? deliveryFare : 0;
  const titleByService = {
    ride: ['Book a ride', 'A nearby driver, a little less waiting.'],
    food: ['Good food, on its way', 'A small menu of KL favourites, selected nearby.'],
    delivery: ['Send something across town', 'Add every stop to your courier route.'],
  } as const;

  function openService(next: Service) {
    setService(next);
    setSubmitted(false);
    if (next === 'delivery') {
      setStops(['']);
      setParcelSize('small');
    }
    if (next === 'food') {
      setPromoCodeInput('');
      setAppliedPromoCode('');
      setPromoMessage('');
      setPromoError(false);
    }
  }
  function closeService() {
    setService(null);
    setSubmitted(false);
  }
  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2800);
  }
  function applyPromoCode() {
    const normalizedCode = promoCodeInput.trim().toUpperCase();
    setPromoError(false);
    if (!normalizedCode) {
      setAppliedPromoCode('');
      setPromoMessage('');
      return;
    }
    const match = promotions?.find(
      (promotion) =>
        promotion.isActive &&
        promotion.code?.toUpperCase() === normalizedCode &&
        (promotion.placement === 'code' || promotion.placement === 'both'),
    );
    if (!match) {
      setAppliedPromoCode('');
      setPromoError(true);
      setPromoMessage('That code is not active. Check the spelling and try again.');
      return;
    }
    setAppliedPromoCode(match.code ?? '');
    setPromoMessage('');
  }
  function completeService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!service) return;
    if (serviceTotal > walletBalance) {
      showToast('Not enough wallet balance. Add money after secure payments are connected.');
      return;
    }
    if (service === 'ride') {
      if (!rideDestination.trim()) return;
      setLastActivity(`Ride to ${rideDestination}`);
    } else if (service === 'food') {
      if (!foodTotal) return;
      setLastActivity('KL favourites order');
    } else {
      const validStops = stops.filter((stop) => stop.trim());
      if (validStops.length === 0) return;
      setLastActivity(`Courier · ${validStops.length} ${validStops.length === 1 ? 'stop' : 'stops'}`);
    }
    setSubmitted(true);
  }
  function topUpWallet() {
    showToast('Secure payments are not connected yet. No money was added.');
  }
  useEffect(() => {
    if (!service) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeService();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [service]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a href="/" className="brand" aria-label="PayFood home" data-testid="link-home">
          <span className="brand-mark"><ArrowDownLeft size={21} strokeWidth={2.7} /></span>
          <span className="brand-name">payfood</span>
        </a>
        <div className="topbar-location" data-testid="text-current-location">
          <MapPin size={15} /><span>Delivering around</span><strong>KLCC, Kuala Lumpur</strong>
        </div>
        {isLoaded && user ? (
          <div className="account-controls">
            {ownerStatus?.isOwner && <Link className="owner-nav-link" href="/owner/promotions" data-testid="link-owner-promotions">Owner tools</Link>}
            <button className="profile-button" type="button" onClick={() => signOut({ redirectUrl: basePath || '/' })} data-testid="button-profile">
              <span className="avatar">{(user.firstName?.[0] || user.username?.[0] || user.primaryEmailAddress?.emailAddress?.[0] || 'P').toUpperCase()}</span>
              <span>{user.firstName || user.username || user.primaryEmailAddress?.emailAddress || 'Account'}</span><ChevronRight size={14} />
            </button>
          </div>
        ) : isLoaded ? (
          <div className="auth-links"><Link href="/sign-in" className="auth-link" data-testid="link-sign-in">Sign in</Link><Link href="/sign-up" className="auth-link auth-link-primary" data-testid="link-sign-up">Create account</Link></div>
        ) : <div className="profile-skeleton" aria-label="Loading account" />}
      </header>
      <div className="page-wrap">
        <div className="welcome-row">
          <div>
            <div className="eyebrow">Your day, in motion</div>
            <h1 className="welcome-title" data-testid="text-welcome">{user?.firstName ? `Good afternoon, ${user.firstName}.` : 'Good afternoon.'}</h1>
            <p className="welcome-copy">Where can we take you today?</p>
          </div>
          <div className="date-chip"><Clock3 size={14} /> Today · {todayMalaysia}</div>
        </div>
        <PromotionStrip promotions={promotions} loading={promotionsLoading} error={promotionsError} onRetry={() => refetchPromotions()} />
        <div className="dashboard-grid">
          <section className="left-column" aria-label="PayFood services and wallet">
            <article className="wallet-card">
              <div className="wallet-head">
                <div className="wallet-label"><Wallet size={16} /> PayFood wallet</div>
                <button className="wallet-add" onClick={topUpWallet} type="button" data-testid="button-wallet-topup"><Plus size={14} /> Add money</button>
              </div>
              <div className="wallet-amount" data-testid="text-wallet-balance">{money(walletBalance)}</div>
              {user && walletQuery.isError && <div className="wallet-warning" role="alert">Wallet balance could not be loaded. Payments are paused.</div>}
              <div className="wallet-foot"><ShieldCheck size={13} /> One balance for every little journey</div>
            </article>

            <article className="service-card">
              <div className="section-heading">
                <div><h2>What do you need?</h2><p>One app. The city is yours.</p></div>
                <CircleHelp size={17} color="#9aa498" aria-hidden="true" />
              </div>
              <div className="service-list">
                <button className="service-button" type="button" onClick={() => openService('ride')} data-testid="button-service-ride">
                  <span className="service-emoji" aria-hidden="true">🚗</span>
                  <span className="service-text"><strong>🚗 PayRide</strong><span>Pick a place. We’ll get you there.</span></span><ArrowRight className="service-arrow" size={17} />
                </button>
                <button className="service-button" type="button" onClick={() => openService('food')} data-testid="button-service-food">
                  <span className="service-emoji" aria-hidden="true">🍔</span>
                  <span className="service-text"><strong>🍔 PayFood</strong><span>KL favourites, brought to your door.</span></span><ArrowRight className="service-arrow" size={17} />
                </button>
                <button className="service-button" type="button" onClick={() => openService('delivery')} data-testid="button-service-delivery">
                  <span className="service-emoji" aria-hidden="true">📦</span>
                  <span className="service-text"><strong>📦 PayDelivery</strong><span>Send parcels with multiple stops.</span></span><ArrowRight className="service-arrow" size={17} />
                </button>
              </div>
              <div className="recent-line"><span className="recent-dot" /><span>Last activity</span><strong data-testid="text-last-activity">{lastActivity}</strong><ChevronRight size={14} /></div>
            </article>
          </section>

          <section className="map-card" aria-label="Malaysia city map">
            <div className="map-title-row">
              <div className="map-title"><MapPin size={17} /> Malaysia map</div>
              <span className="live-pill">Kuala Lumpur</span>
            </div>
            <div className="map-frame" data-testid="map-klcc">
              <iframe
                title="Interactive Google Map centered on Kuala Lumpur, Malaysia"
                src="https://maps.google.com/maps?q=Kuala%20Lumpur%2C%20Malaysia&region=MY&hl=en&t=&z=12&ie=UTF8&iwloc=&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div className="map-shade" />
            </div>
            <div className="map-caption">
              <span>Kuala Lumpur · Petaling Jaya · Shah Alam</span>
              <span className="map-disclaimer">No live driver locations are shown.</span>
            </div>
          </section>
        </div>
      </div>

      {service && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeService(); }} data-testid="dialog-backdrop">
          <section className="flow-panel" role="dialog" aria-modal="true" aria-labelledby="flow-title" data-testid={`dialog-${service}`}>
            <div className="flow-head">
              <div>
                <div className="flow-kicker">{service === 'ride' ? 'PayRide' : service === 'food' ? 'PayFood' : 'PayDelivery'} · KLCC demo</div>
                <h2 id="flow-title">{titleByService[service][0]}</h2>
                <p>{titleByService[service][1]}</p>
              </div>
              <button className="close-button" type="button" onClick={closeService} aria-label="Close service flow" data-testid="button-close-flow"><X size={18} /></button>
            </div>
            {!submitted ? (
              <form className="form-stack" onSubmit={completeService}>
                {service === 'ride' && <>
                  <label className="field-label">Pickup location
                    <div className="field-wrap"><MapPin size={16} /><input className="form-input with-icon" value={ridePickup} onChange={(event) => setRidePickup(event.target.value)} required aria-label="Pickup location" data-testid="input-ride-pickup" /></div>
                  </label>
                  <label className="field-label">Where to?
                    <div className="field-wrap"><LocateFixed size={16} /><input className="form-input with-icon" placeholder="Enter a destination" value={rideDestination} onChange={(event) => setRideDestination(event.target.value)} required aria-label="Ride destination" data-testid="input-ride-destination" /></div>
                  </label>
                  <div className="field-label">Choose your ride
                    <div className="choice-row">
                      <button type="button" className={`choice ${rideType === 'PayRide Saver' ? 'active' : ''}`} onClick={() => setRideType('PayRide Saver')} data-testid="button-ride-saver"><strong>PayRide Saver</strong><span>Everyday ride · RM 18.40</span></button>
                      <button type="button" className={`choice ${rideType === 'PayRide Plus' ? 'active' : ''}`} onClick={() => setRideType('PayRide Plus')} data-testid="button-ride-plus"><strong>PayRide Plus</strong><span>More room · RM 26.80</span></button>
                    </div>
                  </div>
                  <div className="note-box">Pickup is set around KLCC. Driver and fare details are simulated; this demo does not place a live ride request.</div>
                </>}
                {service === 'food' && <>
                  <div className="note-box">Neighbourhood picks · <strong>Village Park, Damansara</strong><br />A simulated local menu, prepared for this demo.</div>
                  <div className="food-menu">
                    {menuItems.map((item) => (
                      <div className="food-item" key={item.id} data-testid={`card-menu-${item.id}`}>
                        <span className="food-thumb">{item.emoji}</span>
                        <div className="food-info"><strong>{item.name}</strong><span>{item.detail}</span></div>
                        <span className="food-price">RM {item.price.toFixed(2)}</span>
                        <button className="qty-button" type="button" aria-label={`Remove one ${item.name}`} onClick={() => setQuantities((current) => ({ ...current, [item.id]: Math.max(0, (current[item.id] || 0) - 1) }))} data-testid={`button-remove-${item.id}`}><Minus size={13} /></button>
                        <span className="qty" data-testid={`text-quantity-${item.id}`}>{quantities[item.id] || 0}</span>
                        <button className="qty-button" type="button" aria-label={`Add one ${item.name}`} onClick={() => setQuantities((current) => ({ ...current, [item.id]: (current[item.id] || 0) + 1 }))} data-testid={`button-add-${item.id}`}><Plus size={13} /></button>
                      </div>
                    ))}
                  </div>
                  <div className="promo-code-control">
                    <label className="field-label" htmlFor="input-food-promo">Promo code</label>
                    <div className="promo-code-row">
                      <input
                        id="input-food-promo"
                        className="form-input"
                        value={promoCodeInput}
                        onChange={(event) => setPromoCodeInput(event.target.value)}
                        placeholder="Enter a PayFood code"
                        data-testid="input-food-promo"
                      />
                      <button
                        className="promo-apply-button"
                        type="button"
                        onClick={applyPromoCode}
                        disabled={promotionsLoading}
                        data-testid="button-apply-promo"
                      >
                        Apply
                      </button>
                    </div>
                    {promoFeedback && <p className={`promo-feedback ${promoError ? 'error' : ''}`} role="status" data-testid="status-promo-feedback">{promoFeedback}</p>}
                  </div>
                  <label className="field-label">Delivery address
                    <div className="field-wrap"><MapPin size={16} /><input className="form-input with-icon" defaultValue="KLCC, Kuala Lumpur" aria-label="Food delivery address" data-testid="input-food-address" /></div>
                  </label>
                </>}
                {service === 'delivery' && <>
                  <label className="field-label">Pickup from
                    <div className="field-wrap"><MapPin size={16} /><input className="form-input with-icon" defaultValue="KLCC, Kuala Lumpur" required aria-label="Courier pickup location" data-testid="input-delivery-pickup" /></div>
                  </label>
                  <div className="field-label">Delivery stops
                    <div className="stop-list">
                      {stops.map((stop, index) => (
                        <div className="stop-row" key={`stop-${index}`}>
                          <label className="sr-only" htmlFor={`delivery-stop-${index}`}>Delivery stop {index + 1}</label>
                          <div className="field-wrap"><MapPin size={16} /><input id={`delivery-stop-${index}`} className="form-input with-icon" value={stop} onChange={(event) => setStops((current) => current.map((value, i) => i === index ? event.target.value : value))} placeholder={`Stop ${index + 1} address`} required={index === 0} data-testid={`input-delivery-stop-${index + 1}`} /></div>
                          {stops.length > 1 && <button type="button" className="remove-stop" aria-label={`Remove stop ${index + 1}`} onClick={() => setStops((current) => current.filter((_, i) => i !== index))} data-testid={`button-remove-stop-${index + 1}`}><X size={15} /></button>}
                        </div>
                      ))}
                    </div>
                    {stops.length < 5 && <button className="subtle-button" type="button" onClick={() => setStops((current) => [...current, ''])} data-testid="button-add-stop"><Plus size={14} /> Add another stop</button>}
                  </div>
                  <label className="field-label">Parcel size
                    <select className="form-select" value={parcelSize} onChange={(event) => setParcelSize(event.target.value as ParcelSize)} data-testid="select-parcel-size">
                      <option value="small">Small parcel · up to 2 kg</option><option value="medium">Medium parcel · up to 10 kg</option><option value="large">Large parcel · up to 20 kg</option>
                    </select>
                  </label>
                  <div className="note-box">Local courier route is simulated. Add up to five delivery stops; no rider will be dispatched.</div>
                </>}
                {serviceTotal > walletBalance && (
                  <div className="note-box" role="alert" data-testid="status-insufficient-balance">
                    Not enough wallet balance. Add money after secure payments are connected.
                  </div>
                )}
                {service === 'food' && promoDiscount > 0 && (
                  <div className="promo-discount-line" data-testid="text-promo-discount">
                    <span>Promo savings</span><strong>− {money(promoDiscount)}</strong>
                  </div>
                )}
                <div className="flow-summary">
                  <span><CreditCard size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />PayFood wallet</span>
                  <strong data-testid="text-flow-total">{money(service === 'ride' ? rideFare : service === 'food' ? foodPayable : deliveryFare)}</strong>
                </div>
                <button className="submit-button" type="submit" disabled={walletQuery.isError || serviceTotal > walletBalance || (service === 'food' ? foodTotal === 0 : service === 'delivery' ? !stops.some((stop) => stop.trim()) : !rideDestination.trim())} data-testid="button-submit-order">
                  {service === 'ride' ? 'Find a nearby ride' : service === 'food' ? 'Place demo order' : 'Request demo courier'} <ArrowRight size={16} />
                </button>
              </form>
            ) : (
              <div className="success-panel" role="status" data-testid="status-flow-success">
                <div className="success-icon"><Check size={22} /></div>
                <strong>{service === 'ride' ? 'Ride request ready' : service === 'food' ? 'Order placed' : 'Courier route ready'}</strong>
                <p>{service === 'ride' ? `A simulated driver is nearby for your trip to ${rideDestination}.` : service === 'food' ? 'Your KL favourites are being prepared in this demo.' : `${stops.filter(Boolean).length} stop${stops.filter(Boolean).length === 1 ? '' : 's'} added to your simulated route.`}<br />{money(service === 'ride' ? rideFare : service === 'food' ? foodPayable : deliveryFare)} deducted from your demo wallet.</p>
                <button type="button" className="submit-button" onClick={closeService} data-testid="button-done-flow">Back to PayFood</button>
              </div>
            )}
            <div className="flow-summary" style={{ marginTop: 22 }}>
              <span>Available balance</span><strong style={{ fontSize: 15 }} data-testid="text-flow-balance">{money(walletBalance)}</strong>
            </div>
          </section>
        </div>
      )}
      {toast && <div className="toast-message" role="status" data-testid="status-toast">{toast}</div>}
    </main>
  );
}

function PromotionStrip({ promotions, loading, error, onRetry }: {
  promotions?: Promotion[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const shown =
    promotions?.find((promotion) => promotion.isActive && (promotion.placement === 'featured' || promotion.placement === 'both')) ??
    promotions?.find((promotion) => promotion.isActive && promotion.code);
  const displayedCode =
    shown?.code && (shown.placement === 'both' || shown.placement === 'code')
      ? shown.code
      : null;
  return (
    <section className="promotion-strip" aria-label="Active customer promotion" data-testid="section-customer-promotion">
      {loading ? (
        <div className="promotion-loading"><span /><span /><span /></div>
      ) : error ? (
        <div className="promotion-error"><div><strong>Offers are taking a short break.</strong><span>We couldn’t load the latest PayFood promotions.</span></div><button type="button" onClick={onRetry}>Try again</button></div>
      ) : shown ? (
        <>
          <div className="promotion-spark" aria-hidden="true"><span>%</span></div>
          <div className="promotion-copy"><span className="promotion-eyebrow">A little extra for your next order</span><h2>{shown.title}</h2><p>{shown.description}</p></div>
          <div className="promotion-value"><strong>RM {shown.discountAmount.toFixed(2)}</strong><span>off{shown.minimumOrder !== null ? ` · min. RM ${shown.minimumOrder.toFixed(2)}` : ''}</span></div>
          {displayedCode && <div className="promotion-code"><span>Use code</span><strong>{displayedCode}</strong></div>}
        </>
      ) : (
        <div className="promotion-empty"><span className="promotion-empty-mark">PF</span><div><strong>No active offers right now</strong><span>Check back soon — there’s always something good around KL.</span></div></div>
      )}
    </section>
  );
}

function OwnerPromotions() {
  const { user, isLoaded } = useUser();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const ownerQuery = useGetOwnerStatus({
    query: { enabled: isLoaded && !!user, queryKey: getGetOwnerStatusQueryKey() },
  });
  const isOwner = ownerQuery.data?.isOwner === true;
  const promotionQuery = useListOwnerPromotions({
    query: { enabled: isOwner, queryKey: getListOwnerPromotionsQueryKey() },
  });
  const createPromotion = useCreateOwnerPromotion();
  const updatePromotion = useUpdateOwnerPromotion();
  const [notice, setNotice] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState('');
  const [minimumOrder, setMinimumOrder] = useState('');
  const [placement, setPlacement] = useState<PromotionPlacement>('both');
  const [editingPromotionId, setEditingPromotionId] = useState<string | null>(null);
  const isSaving = createPromotion.isPending || updatePromotion.isPending;

  function resetPromotionForm() {
    setEditingPromotionId(null);
    setTitle('');
    setDescription('');
    setCode('');
    setDiscount('');
    setMinimumOrder('');
    setPlacement('both');
  }

  function startEditing(promotion: Promotion) {
    setEditingPromotionId(promotion.id);
    setTitle(promotion.title);
    setDescription(promotion.description);
    setCode(promotion.code ?? '');
    setDiscount(promotion.discountAmount.toFixed(2));
    setMinimumOrder(
      promotion.minimumOrder === null ? '' : promotion.minimumOrder.toFixed(2),
    );
    setPlacement(promotion.placement);
    setNotice('');
  }

  async function savePromotion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const editId = editingPromotionId;
    const input: PromotionInput = {
      title: title.trim(),
      description: description.trim(),
      code: code.trim() ? code.trim().toUpperCase() : null,
      discountAmount: Number(discount),
      minimumOrder: minimumOrder.trim() ? Number(minimumOrder) : null,
      placement,
    };
    try {
      if (editId) {
        await updatePromotion.mutateAsync({ id: editId, data: input });
      } else {
        await createPromotion.mutateAsync({ data: input });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getListOwnerPromotionsQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getListPromotionsQueryKey() }),
      ]);
      resetPromotionForm();
      setNotice(editId ? 'Promotion updated.' : 'Promotion created and ready to manage.');
    } catch {
      setNotice(editId
        ? 'We couldn’t update that promotion. Check the details and promo code.'
        : 'We couldn’t create that promotion. Please check the details and try again.');
    }
  }
  async function toggle(promotion: Promotion) {
    setNotice('');
    try {
      await updatePromotion.mutateAsync({ id: promotion.id, data: { isActive: !promotion.isActive } });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getListOwnerPromotionsQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getListPromotionsQueryKey() }),
      ]);
      setNotice(promotion.isActive ? 'Promotion deactivated.' : 'Promotion activated.');
    } catch {
      setNotice('We couldn’t update the promotion. Please try again.');
    }
  }

  return (
    <main className="owner-page">
      <header className="owner-topbar">
        <Link href="/" className="brand" aria-label="PayFood home"><span className="brand-mark"><ArrowDownLeft size={21} strokeWidth={2.7} /></span><span className="brand-name">payfood</span></Link>
        <button className="owner-back" type="button" onClick={() => setLocation('/')}>Back to dashboard <ArrowRight size={15} /></button>
      </header>
      <div className="owner-content">
                <div className="owner-heading"><div><div className="eyebrow">{isOwner ? 'Owner panel · Ethan Yin' : 'PayFood partner tools'}</div><h1>Promotions</h1><p>Give KL a reason to order something good.</p></div><span className="owner-heading-mark">PF <span>OWNER</span></span></div>
        {!isLoaded || (user && ownerQuery.isLoading) ? (
          <div className="owner-loading"><span /><span /><span /></div>
        ) : !user ? (
          <section className="access-card"><div className="access-symbol">↗</div><h2>Sign in to continue</h2><p>Promotion management is available to PayFood owners.</p><Link href="/sign-in" className="owner-primary-link">Sign in to PayFood</Link></section>
        ) : ownerQuery.isError ? (
          <section className="access-card"><div className="access-symbol">!</div><h2>Owner status unavailable</h2><p>We couldn’t verify your access right now. Your promotion tools remain protected.</p><button className="owner-primary-button" type="button" onClick={() => ownerQuery.refetch()}>Try again</button></section>
        ) : !isOwner ? (
          <section className="access-card"><div className="access-symbol">—</div><h2>Access restricted</h2><p>This area is reserved for PayFood owners. Contact your account administrator if you think you should have access.</p><Link href="/" className="owner-primary-link">Return to dashboard</Link></section>
        ) : (
          <div className="owner-grid">
            <section className="promotion-form-card">
              <div className="owner-section-kicker">{editingPromotionId ? 'EDIT OFFER' : 'NEW OFFER'} <span>01</span></div><h2>{editingPromotionId ? 'Edit promotion' : 'Create a promotion'}</h2><p className="owner-form-intro">Keep it clear, useful, and easy to redeem.</p>
              <form className="promotion-form" onSubmit={savePromotion}>
                <label>Promotion title<input value={title} onChange={(e) => setTitle(e.target.value)} minLength={3} maxLength={80} required placeholder="e.g. Lunch is on us" /></label>
                <label>Customer description<textarea value={description} onChange={(e) => setDescription(e.target.value)} minLength={3} maxLength={240} required placeholder="Tell customers what they’ll get." rows={3} /></label>
                <div className="owner-fields-two">
                  <label>Discount (RM)<input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} min="0.01" max="1000" step="0.01" required placeholder="12.00" /></label>
                  <label>Minimum order (RM)<input type="number" value={minimumOrder} onChange={(e) => setMinimumOrder(e.target.value)} min="0" step="0.01" placeholder="No minimum" /></label>
                </div>
                <div className="owner-fields-two">
                  <label>Promo code {placement === 'featured' && <span className="optional-label">Optional</span>}<input value={code} onChange={(e) => setCode(e.target.value)} minLength={3} maxLength={20} required={placement !== 'featured'} placeholder="EATKL" /></label>
                  <label>Placement<select value={placement} onChange={(e) => setPlacement(e.target.value as PromotionPlacement)}><option value="both">Featured + code</option><option value="featured">Featured offer</option><option value="code">Code redemption</option></select></label>
                </div>
                {notice && <p className="owner-notice" role="status">{notice}</p>}
                {(createPromotion.isError || updatePromotion.isError) && !notice && <p className="owner-notice error" role="alert">Could not save this promotion.</p>}
                <div className="owner-promotion-form-actions">
                  {editingPromotionId && <button className="owner-cancel-edit" type="button" disabled={isSaving} onClick={resetPromotionForm}>Cancel editing</button>}
                  <button className="owner-primary-button" type="submit" disabled={isSaving}>{isSaving ? (editingPromotionId ? 'Saving changes…' : 'Creating promotion…') : (editingPromotionId ? 'Save changes' : 'Create promotion')} <ArrowRight size={16} /></button>
                </div>
              </form>
            </section>
            <section className="owner-list-card">
              <div className="owner-list-header"><div><div className="owner-section-kicker">YOUR OFFERS <span>02</span></div><h2>Promotion library</h2></div><span className="offer-count">{promotionQuery.data?.length ?? 0} total</span></div>
              {promotionQuery.isLoading ? <div className="owner-list-skeleton"><span /><span /><span /></div> :
                promotionQuery.isError ? <div className="owner-list-state"><strong>Couldn’t load promotions</strong><span>Your offers are safe. Please try again.</span><button type="button" onClick={() => promotionQuery.refetch()}>Retry</button></div> :
                !promotionQuery.data?.length ? <div className="owner-list-state"><strong>Your first offer starts here.</strong><span>Create a promotion and it will appear in this list.</span></div> :
                <div className="promotion-list">{promotionQuery.data.map((promotion) => (
                  <article className={`owner-promotion ${promotion.isActive ? 'is-active' : ''}`} key={promotion.id} data-testid={`card-owner-promotion-${promotion.id}`}>
                    <div className="owner-promotion-top"><span className={`status-pill ${promotion.isActive ? 'active' : ''}`}><i />{promotion.isActive ? 'Active' : 'Inactive'}</span><span className="placement-label">{promotion.placement === 'both' ? 'Featured + code' : promotion.placement === 'featured' ? 'Featured' : 'Code offer'}</span></div>
                    <h3>{promotion.title}</h3><p>{promotion.description}</p>
                    <div className="owner-promotion-meta"><strong>RM {promotion.discountAmount.toFixed(2)} off</strong>{promotion.minimumOrder !== null && <span>Minimum RM {promotion.minimumOrder.toFixed(2)}</span>}{promotion.code && <code>{promotion.code}</code>}</div>
                    <div className="owner-promotion-actions">
                      <button className="edit-promotion" type="button" disabled={isSaving} onClick={() => startEditing(promotion)} data-testid={`button-edit-promotion-${promotion.id}`}>Edit offer</button>
                      <button className={`toggle-promotion ${promotion.isActive ? 'deactivate' : ''}`} type="button" disabled={isSaving} onClick={() => toggle(promotion)} data-testid={`button-toggle-promotion-${promotion.id}`}>{promotion.isActive ? 'Deactivate' : 'Activate'}</button>
                    </div>
                  </article>
                ))}</div>}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

function SignInPage() {
  return <div className="clerk-page"><div className="clerk-intro"><Link href="/" className="brand dark-brand"><span className="brand-mark"><ArrowDownLeft size={21} strokeWidth={2.7} /></span><span className="brand-name">payfood</span></Link><span className="clerk-kicker">GOOD THINGS START HERE</span><h1>Your city,<br /><em>in good hands.</em></h1><p>One account for the rides, meals and little deliveries that keep Kuala Lumpur moving.</p><span className="clerk-place">KUALA LUMPUR · MALAYSIA</span></div><div className="clerk-card-wrap"><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} /></div></div>;
}
function SignUpPage() {
  return <div className="clerk-page"><div className="clerk-intro"><Link href="/" className="brand dark-brand"><span className="brand-mark"><ArrowDownLeft size={21} strokeWidth={2.7} /></span><span className="brand-name">payfood</span></Link><span className="clerk-kicker">YOUR KL, A LITTLE EASIER</span><h1>Make room<br />for <em>more day.</em></h1><p>Join PayFood for the journeys, neighbourhood favourites and quick errands in between.</p><span className="clerk-place">BUILT FOR EVERYDAY MALAYSIA</span></div><div className="clerk-card-wrap"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} /></div></div>;
}

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/owner/promotions" component={OwnerPromotions} />
        <Route path="/sign-in/*?" component={SignInPage} />
        <Route path="/sign-up/*?" component={SignUpPage} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function ClerkRouter() {
  const [, setLocation] = useLocation();
  if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: 'Welcome back', subtitle: 'Good to have you here again.' } },
        signUp: { start: { title: 'Come on in', subtitle: 'A better everyday starts with PayFood.' } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkRouter />
    </WouterRouter>
  );
}

export default App;
