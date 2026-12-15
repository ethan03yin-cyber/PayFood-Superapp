import { useEffect, useState } from 'react';
import { ClerkProvider, SignIn, SignUp, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Ban, Bike, CheckCircle2,
  Clock, Coffee, Home, MapPin, Play, Plus, Search, Shield,
  ShieldAlert, ShieldCheck, Sparkles, Store, Tag, Trash2, Users
} from 'lucide-react';
import { Link, Route, Router, Switch } from 'wouter';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const REMEMBER_KEY = 'sandgo.remembered-identifier';
const REMEMBER_ENABLED_KEY = 'sandgo.remember-identifier-enabled';
const BANNED_STORAGE_KEY = 'sandgo.banned-users';
const PROMO_STORAGE_KEY = 'sandgo.owner-promos';
const PRODUCTS_STORAGE_KEY = 'sandgo.marketplace-items';
const SELLER_SUB_KEY = 'sandgo.seller-subscription';
const DEMO_MODE_KEY = 'sandgo.demo-mode';
const DEMO_PASS_KEY = 'sandgo.demo-password';
const DEMO_UNLOCKED_KEY = 'sandgo.demo-session-unlocked';
const DEMO_CODES_KEY = 'sandgo.owner-demo-codes';
const WALLET_BALANCE_KEY = 'sandgo.wallet-balance';
const PAYLATER_BALANCE_KEY = 'sandgo.paylater-limit';
const DRIVER_GPS_KEY = 'sandgo.driver-live-gps';

const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
const DISPLAY_NAME = 'SandGo';

if (typeof document !== 'undefined') {
  document.title = isMobile
    ? 'SandGo'
    : 'SandGo (Enjoy future life, enjoy craving, even foods)';
}

type BannedUser = { identifier: string; reason: string; date: string };
type PromoCode = { code: string; discountRM: number; description: string };
type DemoCode = { code: string; bonusRM: number; note: string };
type DriverGPS = { lat: number; lng: number; active: boolean; updatedAt: string };
type MarketItem = {
  id: string; name: string; category: 'Food' | 'Drink' | 'Product';
  price: number; seller: string; state: string; emoji: string;
};
type RideRequest = {
  id: string; passengerName: string; route: string;
  distanceKm: number; isLongRide: boolean; longRideExtra: number;
};

const MALAYSIA_STATES = [
  'Kuala Lumpur', 'Selangor (PJ / Shah Alam)', 'Penang', 'Johor', 'Melaka',
  'Perak', 'Negeri Sembilan', 'Pahang', 'Kedah', 'Kelantan', 'Terengganu',
  'Perlis', 'Sabah', 'Sarawak', 'Putrajaya', 'Labuan'
];

const DEFAULT_ITEMS: MarketItem[] = [
  { id: 'item-1', name: 'Nasi Lemak Ayam Rendang', category: 'Food', price: 14.90, seller: 'Dapur KL', state: 'Kuala Lumpur', emoji: '🍛' },
  { id: 'item-2', name: 'Iced Teh Tarik Kaw', category: 'Drink', price: 5.50, seller: 'Kopi PJ', state: 'Selangor (PJ / Shah Alam)', emoji: '🧋' },
  { id: 'item-3', name: 'Penang Char Kuey Teow', category: 'Food', price: 12.00, seller: 'Georgetown Wok', state: 'Penang', emoji: '🍜' },
  { id: 'item-4', name: 'Wireless Mini Powerbank', category: 'Product', price: 45.00, seller: 'TechMart MY', state: 'Johor', emoji: '🔋' },
];

const DEFAULT_PROMOS: PromoCode[] = [
  { code: 'SANDGO5', discountRM: 5, description: 'RM 5 off any Malaysia order or ride' },
];

const DEFAULT_DEMO_CODES: DemoCode[] = [
  { code: 'FAMILY100', bonusRM: 100, note: 'Free RM 100 Family Play Credit' },
];

const MALAYSIA_RIDES: RideRequest[] = [
  { id: 'R-01', passengerName: 'Aiman', route: 'SS2 Petaling Jaya → KL Sentral', distanceKm: 12, isLongRide: false, longRideExtra: 0 },
  { id: 'R-02', passengerName: 'Mei Ling', route: 'Kuala Lumpur → Georgetown, Penang (Long Ride)', distanceKm: 355, isLongRide: true, longRideExtra: 180 },
  { id: 'R-03', passengerName: 'Hafiz', route: 'Subang Jaya → Johor Bahru Sentral (Long Ride)', distanceKm: 330, isLongRide: true, longRideExtra: 165 },
  { id: 'R-04', passengerName: 'Priya', route: 'Bangsar → Mid Valley', distanceKm: 5, isLongRide: false, longRideExtra: 0 },
];

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch { /* ignore storage errors */ }
}

function checkIsOwner(user: ReturnType<typeof useUser>['user'], isLoaded: boolean): boolean {
  if (!isLoaded || !user) return false;
  return (
    user.publicMetadata?.role === 'owner' ||
    (user.username || '').toLowerCase() === 'ethan03' ||
    (user.primaryEmailAddress?.emailAddress || '').toLowerCase().startsWith('ethan03')
  );
}

function rememberedIdentifier() {
  try { return window.localStorage.getItem(REMEMBER_KEY) || ''; } catch { return ''; }
}
function rememberedPreference() {
  try { return window.localStorage.getItem(REMEMBER_ENABLED_KEY) === 'true'; } catch { return false; }
}

function Brand({ suffix = '' }: { suffix?: string }) {
  return (
    <Link href="/" className="pf-brand" aria-label="SandGo home">
      <div className="pf-brand-mark"><ArrowDownLeft size={22} strokeWidth={2.8} /></div>
      <div>{DISPLAY_NAME}{suffix ? ` ${suffix}` : ''}</div>
    </Link>
  );
}

function HeaderActions() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const isOwner = checkIsOwner(user, isLoaded);

  return (
    <div className="pf-header-actions">
      {isLoaded && user ? (
        <>
          {isOwner && (
            <Link
              href="/owner"
              style={{
                background: '#d93025', color: '#ffffff', padding: '5px 12px',
                borderRadius: '999px', fontSize: '12px', fontWeight: 700,
                textDecoration: 'none', letterSpacing: '0.04em',
              }}
            >
              OWNER PANEL
            </Link>
          )}
          <div className="pf-greeting">Hi, {user.firstName || user.username || 'there'}</div>
          <button className="pf-text-button" onClick={() => signOut({ redirectUrl: basePath || '/' })}>Sign out</button>
        </>
      ) : (
        <>
          <Link className="pf-text-button" href="/sign-in">Sign in</Link>
          <Link className="pf-small-cta" href="/sign-up">Create account <ArrowRight size={15}/></Link>
        </>
      )}
    </div>
  );
}

function BannedGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const bannedList = loadJSON<BannedUser[]>(BANNED_STORAGE_KEY, []);
  const isDemoMode = loadJSON<boolean>(DEMO_MODE_KEY, true);
  const demoPass = loadJSON<string>(DEMO_PASS_KEY, 'ethan03');
  const isOwner = checkIsOwner(user, isLoaded);

  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try { return window.sessionStorage.getItem(DEMO_UNLOCKED_KEY) === 'true'; } catch { return false; }
  });
  const [passAttempt, setPassAttempt] = useState('');
  const [passError, setPassError] = useState('');

  if (isLoaded && user) {
    const email = (user.primaryEmailAddress?.emailAddress || '').toLowerCase();
    const username = (user.username || '').toLowerCase();
    const match = !isOwner && bannedList.find(
      b => b.identifier.toLowerCase() === email || (username && b.identifier.toLowerCase() === username)
    );
    if (match) {
      return (
        <main className="pf-app" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <div className="pf-service-card" style={{ maxWidth: '480px', margin: '0 auto', border: '2px solid #d93025' }}>
            <ShieldAlert size={42} color="#d93025" style={{ margin: '0 auto 12px' }} />
            <h2>Account Suspended</h2>
            <p>Your SandGo account has been banned by the Owner.</p>
            <p style={{ fontSize: '13px', opacity: 0.8 }}>Reason: {match.reason}</p>
            <button type="button" className="pf-primary-button" style={{ marginTop: '16px' }} onClick={() => signOut({ redirectUrl: basePath || '/' })}>Sign out</button>
          </div>
        </main>
      );
    }
  }

  function handleUnlockDemo(e: React.FormEvent) {
    e.preventDefault();
    if (passAttempt === demoPass) {
      setUnlocked(true);
      setPassError('');
      try { window.sessionStorage.setItem(DEMO_UNLOCKED_KEY, 'true'); } catch { /* ignore */ }
    } else {
      setPassError('Wrong password! Ask the SandGo Owner for the Demo Password.');
    }
  }

  if (isDemoMode && !isOwner && !unlocked) {
    return (
      <main className="pf-app" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <div className="pf-service-card" style={{ maxWidth: '420px', margin: '0 auto', border: '2px solid #f59e0b' }}>
          <Shield size={40} color="#d97706" style={{ margin: '0 auto 12px' }} />
          <h2>SandGo Demo Mode Locked</h2>
          <p>This app is currently in private Family Demo Mode. Enter the Owner’s Demo Password to continue.</p>
          <form onSubmit={handleUnlockDemo} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px' }}>
            <input type="password" placeholder="Enter Demo Password" value={passAttempt} onChange={e => setPassAttempt(e.target.value)} style={{ padding: '12px', borderRadius: '10px', border: '1px solid #d1d5db', textAlign: 'center' }} />
            {passError && <p style={{ color: '#d93025', fontSize: '13px', fontWeight: 600 }}>{passError}</p>}
            <button type="submit" className="pf-primary-button">Unlock Demo Mode</button>
          </form>
          <div style={{ marginTop: '14px' }}><Link href="/sign-in" style={{ fontSize: '13px', color: '#6b7280' }}>Owner Sign In</Link></div>
        </div>
      </main>
    );
  }

  return (
    <>
      {isDemoMode && (
        <div style={{ background: '#fef3c7', color: '#92400e', textAlign: 'center', padding: '6px 12px', fontSize: '12px', fontWeight: 700, borderBottom: '1px solid #f59e0b' }}>
          🔒 DEMO MODE ON (Password Protected) — Family Test &amp; Play Mode
        </div>
      )}
      {children}
    </>
  );
}

function LiveDriverTracker() {
  const [driverGps, setDriverGps] = useState<DriverGPS>(() =>
    loadJSON<DriverGPS>(DRIVER_GPS_KEY, { lat: 3.1073, lng: 101.6067, active: true, updatedAt: 'Live' })
  );
  const [simOffset, setSimOffset] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      const latest = loadJSON<DriverGPS | null>(DRIVER_GPS_KEY, null);
      if (latest) {
        setDriverGps(latest);
      } else {
        setSimOffset(prev => (prev >= 0.004 ? 0 : Number((prev + 0.0005).toFixed(4))));
      }
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const lat = Number((driverGps.lat + simOffset).toFixed(5));
  const lng = Number((driverGps.lng + simOffset).toFixed(5));
  const etaMins = Math.max(1, Math.round((0.005 - simOffset) * 800));
  const mapUrl = `https://openstreetmap.org{lng - 0.01}%2C${lat - 0.01}%2C${lng + 0.01}%2C${lat + 0.01}&layer=mapnik&marker=${lat}%2C${lng}`;

  return (
    <div className="pf-service-card" style={{ marginTop: '16px', padding: '16px', border: '1.5px solid #16a34a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
        <div>
          <p className="pf-kicker" style={{ color: '#16a34a', margin: 0 }}>🛰️ LIVE DRIVER GPS TRACKER</p>
          <h3 style={{ margin: '4px 0' }}>🚗 Driver is {etaMins} min{etaMins > 1 ? 's' : ''} away</h3>
          <p style={{ fontSize: '13px', opacity: 0.85, margin: 0 }}>Live Coordinates: {lat}, {lng} · Updated {driverGps.updatedAt}</p>
        </div>
        <a href={`https://google.com{lat},${lng}`} target="_blank" rel="noreferrer" className="pf-small-cta">
          Open Full Map <ArrowUpRight size={14} />
        </a>
      </div>
      <iframe title="Live Driver Map" src={mapUrl} style={{ width: '100%', height: '220px', border: 'none', borderRadius: '12px' }} />
    </div>
  );
}

function SandGoWallets({
  walletRM, setWalletRM, payLaterRM, setPayLaterRM, onNotify
}: {
  walletRM: number;
  setWalletRM: (v: number) => void;
  payLaterRM: number;
  setPayLaterRM: (v: number) => void;
  onNotify: (msg: string) => void;
}) {
  const { user, isLoaded } = useUser();
  const [topUpAmount, setTopUpAmount] = useState('20');
  const [method, setMethod] = useState<'TnG eWallet' | 'Online Banking (FPX)'>('TnG eWallet');
  const [demoInput, setDemoInput] = useState('');

  if (!isLoaded || !user) return null;

  const isDemoOn = loadJSON<boolean>(DEMO_MODE_KEY, true);
  const demoCodes = loadJSON<DemoCode[]>(DEMO_CODES_KEY, DEFAULT_DEMO_CODES);

  function handleTopUp(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(topUpAmount);
    if (isNaN(amt) || amt <= 0) {
      onNotify('Enter a valid RM amount to top up.');
      return;
    }
    const updated = Number((walletRM + amt).toFixed(2));
    setWalletRM(updated);
    saveJSON(WALLET_BALANCE_KEY, updated);
    onNotify(`Top-Up Success! Added RM ${amt.toFixed(2)} via ${method}. New SandGo Wallet: RM ${updated.toFixed(2)}`);
  }

  function handleRedeemDemoCode(e: React.FormEvent) {
    e.preventDefault();
    const found = demoCodes.find(d => d.code.toUpperCase() === demoInput.trim().toUpperCase());
    if (!found) {
      onNotify('Invalid Demo Code. Ask the Owner for an active family demo code!');
      return;
    }
    const updated = Number((walletRM + found.bonusRM).toFixed(2));
    setWalletRM(updated);
    saveJSON(WALLET_BALANCE_KEY, updated);
    setDemoInput('');
    onNotify(`Demo Code ${found.code} redeemed! +RM ${found.bonusRM.toFixed(2)} added to SandGo Wallet!`);
  }

  return (
    <section className="pf-service-section" id="wallets">
      <div className="pf-section-heading">
        <div>
          <p className="pf-kicker">💳 YOUR SANDGO PAYMENTS</p>
          <h2>SandGo Wallet &amp; Sand Pay Later</h2>
        </div>
        <p>Signed in as {user.firstName || user.username}</p>
      </div>

      <div className="pf-service-grid">
        <article className="pf-service-card ride-card">
          <div className="pf-service-top">
            <div className="pf-service-icon">👛</div>
            <div className="pf-card-tag">SANDGO WALLET</div>
          </div>
          <h3>Balance: RM {walletRM.toFixed(2)}</h3>
          <p>Add money with <strong>TnG eWallet</strong> or <strong>Malaysian Bank (FPX)</strong> to pay for rides, food, drinks &amp; products.</p>
          <form onSubmit={handleTopUp} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
            <select value={method} onChange={e => setMethod(e.target.value as 'TnG eWallet' | 'Online Banking (FPX)')} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db', fontWeight: 600 }}>
              <option value="TnG eWallet">Touch 'n Go eWallet (TnG)</option>
              <option value="Online Banking (FPX)">Bank Transfer / FPX (Maybank, CIMB, Public Bank)</option>
            </select>
            <input type="number" min={1} step="1" value={topUpAmount} onChange={e => setTopUpAmount(e.target.value)} style={{ width: '80px', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
            <button type="submit" className="pf-small-cta">+ Add Money</button>
          </form>
          {isDemoOn && (
            <form onSubmit={handleRedeemDemoCode} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #d1d5db' }}>
              <input placeholder="Demo Code (e.g. FAMILY100)" value={demoInput} onChange={e => setDemoInput(e.target.value)} style={{ flex: '1 1 140px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #f59e0b', background: '#fffbeb' }} />
              <button type="submit" className="pf-small-cta" style={{ background: '#d97706' }}>Redeem Demo Code</button>
            </form>
          )}
        </article>

        <article className="pf-service-card market-card">
          <div className="pf-service-top">
            <div className="pf-service-icon">⏳</div>
            <div className="pf-card-tag">SAND PAY LATER</div>
          </div>
          <h3>Available Limit: RM {payLaterRM.toFixed(2)}</h3>
          <p>Order meals, drinks, or Malaysia rides now and pay later inside SandGo.</p>
          <button type="button" className="pf-card-link" onClick={() => {
            const reset = 200.0;
            setPayLaterRM(reset);
            saveJSON(PAYLATER_BALANCE_KEY, reset);
            onNotify('Sand Pay Later limit verified (RM 200.00 available)!');
          }}>
            Verify Sand Pay Later Limit <ArrowRight size={16} />
          </button>
        </article>
      </div>
    </section>
  );
}

function HomePage() {
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedState, setSelectedState] = useState('Kuala Lumpur');
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [isLongDistance, setIsLongDistance] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Food' | 'Drink' | 'Product'>('All');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [payWith, setPayWith] = useState<'SandGo Wallet' | 'Sand Pay Later'>('SandGo Wallet');
  const [walletRM, setWalletRM] = useState<number>(() => loadJSON<number>(WALLET_BALANCE_KEY, 50.0));
  const [payLaterRM, setPayLaterRM] = useState<number>(() => loadJSON<number>(PAYLATER_BALANCE_KEY, 200.0));

  const items = loadJSON<MarketItem[]>(PRODUCTS_STORAGE_KEY, DEFAULT_ITEMS);
  const promos = loadJSON<PromoCode[]>(PROMO_STORAGE_KEY, DEFAULT_PROMOS);

  const filteredItems = items.filter(item => {
    const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
    const matchesSearch = !query || item.name.toLowerCase().includes(query.toLowerCase()) || item.state.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesSearch;
  });

  function chargeUser(amount: number, label: string) {
    if (payWith === 'SandGo Wallet') {
      if (walletRM < amount) {
        setNotice(`Not enough balance in SandGo Wallet (RM ${walletRM.toFixed(2)}). Top up via TnG/Bank or switch to Sand Pay Later!`);
        return;
      }
      const next = Number((walletRM - amount).toFixed(2));
      setWalletRM(next);
      saveJSON(WALLET_BALANCE_KEY, next);
      setNotice(`${label} — Paid RM ${amount.toFixed(2)} via SandGo Wallet (Left: RM ${next.toFixed(2)})!`);
    } else {
      if (payLaterRM < amount) {
        setNotice(`Not enough Sand Pay Later limit (RM ${payLaterRM.toFixed(2)}).`);
        return;
      }
      const next = Number((payLaterRM - amount).toFixed(2));
      setPayLaterRM(next);
      saveJSON(PAYLATER_BALANCE_KEY, next);
      setNotice(`${label} — Paid RM ${amount.toFixed(2)} via Sand Pay Later (Limit left: RM ${next.toFixed(2)})!`);
    }
  }

  function handleApplyPromo() {
    const found = promos.find(p => p.code.toUpperCase() === promoInput.trim().toUpperCase());
    if (found) {
      setAppliedPromo(found);
      setNotice(`Promo ${found.code} applied! RM ${found.discountRM.toFixed(2)} discount active.`);
    } else {
      setNotice('Invalid promo code. Check active owner promos.');
    }
  }

  function handleOrderItem(item: MarketItem) {
    const discount = appliedPromo ? appliedPromo.discountRM : 0;
    const finalPrice = Math.max(0, item.price - discount);
    chargeUser(finalPrice, `Ordered ${item.emoji} ${item.name} (${item.state})`);
  }

  return (
    <main className="pf-app">
      <header className="pf-header">
        <Brand />
        <nav className="pf-nav" aria-label="Main navigation">
          <a href="#rides">Rides (All Malaysia)</a>
          <a href="#marketplace">Food, Drinks &amp; Shop</a>
          <Link href="/work">Work &amp; Seller Hub</Link>
        </nav>
        <HeaderActions />
      </header>

      <SandGoWallets walletRM={walletRM} setWalletRM={setWalletRM} payLaterRM={payLaterRM} setPayLaterRM={setPayLaterRM} onNotify={setNotice} />

            <section className="pf-hero">
        <div className="pf-hero-copy">
          <p className="pf-kicker"><Sparkles size={14}/> ALL OF MALAYSIA IN ONE APP</p>
          <h1>Rides, food, drinks &amp; local shops.<br/><em>Across every state.</em></h1>
          <p>Travel anywhere in Malaysia, order hot meals and drinks, or shop local products—all in SandGo.</p>
          <div className="pf-search">
            <MapPin size={18}/>
            <input aria-label="Search" placeholder="Search Nasi Lemak, Teh Tarik, Penang, KL..." value={query} onChange={event => setQuery(event.target.value)} />
            <button type="button" aria-label="Search" onClick={() => setNotice(query ? `Showing results for “${query}” across Malaysia.` : 'Type a food, drink, product, or state to search.')}><Search size={18}/></button>
          </div>
          <div className="pf-trust"><ShieldCheck size={16}/> Nationwide Coverage · 13 States &amp; 3 Federal Territories (RM)</div>
        </div>
        <div className="pf-hero-art" role="img" aria-label="SandGo Malaysia Super-App">
          <div className="pf-art-image"/>
          <div className="pf-float-card pf-float-ride"><div className="pf-float-icon ride-icon">🚗</div><div><b>Malaysia-Wide Rides</b><small>KL, PJ, Penang, JB, Sabah &amp; Sarawak</small></div><ArrowUpRight size={17}/></div>
          <div className="pf-float-card pf-float-food"><div className="pf-float-icon food-icon">🧋</div><div><b>Food, Drinks &amp; Products</b><small>Order from verified RM 10/mo sellers</small></div></div>
          <div className="pf-art-badge">100% MALAYSIA SUPER-APP</div>
        </div>
      </section>

      <section className="pf-service-section" id="rides">
        <div className="pf-section-heading">
          <div>
            <p className="pf-kicker">BOOK A RIDE ANYWHERE IN MALAYSIA</p>
            <h2>Where are you heading today?</h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select value={selectedState} onChange={e => setSelectedState(e.target.value)} style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid #d1d5db', fontWeight: 600 }}>
              {MALAYSIA_STATES.map(state => <option key={state} value={state}>{state}</option>)}
            </select>
            <select value={payWith} onChange={e => setPayWith(e.target.value as 'SandGo Wallet' | 'Sand Pay Later')} style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid #d1d5db', fontWeight: 600 }}>
              <option value="SandGo Wallet">Pay: SandGo Wallet</option>
              <option value="Sand Pay Later">Pay: Sand Pay Later</option>
            </select>
          </div>
        </div>

        <div className="pf-service-card ride-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <input placeholder={`Pickup point in ${selectedState}`} value={pickup} onChange={e => setPickup(e.target.value)} style={{ flex: '1 1 180px', padding: '12px', borderRadius: '10px', border: '1px solid #d1d5db' }} />
          <input placeholder="Destination (Airport, Mall, Outstation...)" value={dropoff} onChange={e => setDropoff(e.target.value)} style={{ flex: '1 1 180px', padding: '12px', borderRadius: '10px', border: '1px solid #d1d5db' }} />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
            <input type="checkbox" checked={isLongDistance} onChange={e => setIsLongDistance(e.target.checked)} />
            Long-Distance / Outstation Ride (+RM 150)
          </label>
          <button type="button" className="pf-primary-button" onClick={() => {
            if (!pickup || !dropoff) { setNotice('Please enter both pickup and destination.'); return; }
            const discount = appliedPromo ? appliedPromo.discountRM : 0;
            const estFare = Math.max(5, (isLongDistance ? 170 : 20) - discount);
            chargeUser(estFare, `${isLongDistance ? 'Long-Distance ' : ''}Ride (${selectedState}: ${pickup} → ${dropoff})`);
          }}>
            Book Ride <ArrowRight size={16} />
          </button>
        </div>

        <LiveDriverTracker />
      </section>

            <section className="pf-service-section" id="marketplace">
        <div className="pf-section-heading">
          <div>
            <p className="pf-kicker">FOOD, DRINKS &amp; PRODUCTS</p>
            <h2>Shop Across Malaysia</h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(['All', 'Food', 'Drink', 'Product'] as const).map(cat => (
              <button key={cat} type="button" onClick={() => setCategoryFilter(cat)} style={{ padding: '8px 14px', borderRadius: '999px', border: '1px solid #d1d5db', fontWeight: 600, cursor: 'pointer', background: categoryFilter === cat ? '#d93025' : '#ffffff', color: categoryFilter === cat ? '#ffffff' : '#111827' }}>{cat}</button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '18px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Tag size={16} />
          <input placeholder="Owner Promo Code (e.g. SANDGO5)" value={promoInput} onChange={e => setPromoInput(e.target.value)} style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }} />
          <button type="button" className="pf-small-cta" onClick={handleApplyPromo}>Apply Discount</button>
          {appliedPromo && <p style={{ fontSize: '13px', fontWeight: 700, color: '#16a34a' }}>Active: {appliedPromo.code} (-RM {appliedPromo.discountRM.toFixed(2)})</p>}
        </div>

        <div className="pf-service-grid">
          {filteredItems.map(item => (
            <article key={item.id} className="pf-service-card market-card">
              <div className="pf-service-top">
                <div className="pf-service-icon">{item.emoji}</div>
                <div className="pf-card-tag">{item.category.toUpperCase()} · {item.state}</div>
              </div>
              <h3>{item.name}</h3>
              <p>Sold by <strong>{item.seller}</strong> · RM {item.price.toFixed(2)}</p>
              <button type="button" className="pf-card-link" onClick={() => handleOrderItem(item)}>
                Order Now (RM {Math.max(0, item.price - (appliedPromo?.discountRM || 0)).toFixed(2)}) <ArrowRight size={16}/>
              </button>
            </article>
          ))}
        </div>
      </section>

      <footer className="pf-footer">
        <Brand />
        <p>Rides, food, drinks &amp; local finds across Malaysia.</p>
        <Link href="/work">Work &amp; Seller Hub <ArrowUpRight size={14}/></Link>
      </footer>

      {notice && (
        <div className="pf-notice" role="status">
          <p>{notice}</p>
          <button type="button" aria-label="Dismiss" onClick={() => setNotice('')}>×</button>
        </div>
      )}
    </main>
  );
}

function WorkPage() {
  const [shiftStatus, setShiftStatus] = useState<'stopped' | 'working' | 'break'>('stopped');
  const [startTime, setStartTime] = useState<string | null>(null);
  const [stopTime, setStopTime] = useState<string | null>(null);
  const [hoursWorked, setHoursWorked] = useState<number>(1);
  const [passengersCount, setPassengersCount] = useState<number>(0);
  const [longRideBonusTotal, setLongRideBonusTotal] = useState<number>(0);
  const [completedRides, setCompletedRides] = useState<string[]>([]);

  const [storeSubscribed, setStoreSubscribed] = useState<boolean>(() => loadJSON<boolean>(SELLER_SUB_KEY, false));
  const [items, setItems] = useState<MarketItem[]>(() => loadJSON<MarketItem[]>(PRODUCTS_STORAGE_KEY, DEFAULT_ITEMS));
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState<'Food' | 'Drink' | 'Product'>('Food');
  const [itemPrice, setItemPrice] = useState('');
  const [itemSeller, setItemSeller] = useState('');
  const [itemState, setItemState] = useState('Kuala Lumpur');
  const [workNotice, setWorkNotice] = useState('');

  const [gpsStatus, setGpsStatus] = useState<string>('GPS Standby');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [kmDriven, setKmDriven] = useState<number>(0);

  const basePassengerPay = passengersCount * 20;
  const totalPayout = (basePassengerPay * Math.max(1, hoursWorked)) + longRideBonusTotal;

  useEffect(() => {
    if (shiftStatus !== 'working') return;
    const timer = setInterval(() => {
      setHoursWorked(prev => Number((prev + 0.02).toFixed(2)));
    }, 60000);
    return () => clearInterval(timer);
  }, [shiftStatus]);

  useEffect(() => {
    if (shiftStatus !== 'working' || !('geolocation' in navigator)) {
      setGpsStatus(shiftStatus === 'working' ? 'GPS Not Supported' : 'GPS Standby');
      return;
    }
    setGpsStatus('🛰️ Connecting Phone GPS...');
    const watchId = navigator.geolocation.watchPosition(
      pos => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(prev => {
          if (prev) {
            const dLat = (next.lat - prev.lat) * 111;
            const dLng = (next.lng - prev.lng) * 109;
            const movedKm = Math.sqrt(dLat * dLat + dLng * dLng);
            if (movedKm > 0.02) {
              setKmDriven(k => Number((k + movedKm).toFixed(2)));
              if (movedKm > 15) setLongRideBonusTotal(b => b + 150);
            }
          }
          return next;
        });
        setGpsStatus('🛰️ Live Phone GPS Active');
        saveJSON(DRIVER_GPS_KEY, {
          lat: next.lat,
          lng: next.lng,
          active: true,
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
      },
      () => setGpsStatus('⚠️ Allow Location Permission on Phone'),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [shiftStatus]);

  function handleStartWork() {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (shiftStatus === 'stopped') {
      setStartTime(now);
      setStopTime(null);
      setPassengersCount(0);
      setHoursWorked(1);
      setLongRideBonusTotal(0);
      setCompletedRides([]);
    }
    setShiftStatus('working');
    setWorkNotice(`ON DUTY (Started ${startTime || now}). Phone GPS active!`);
  }

  function handleEatBreak() {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setShiftStatus('break');
    setWorkNotice(`Break started at ${now}. Go home & eat! Your ${passengersCount} passengers & ${hoursWorked} hrs are saved.`);
  }

  function handleStopWorkGoHome() {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setShiftStatus('stopped');
    setStopTime(now);
    setWorkNotice(`Shift stopped at ${now}. Go home safely! Total payout: RM ${totalPayout.toFixed(2)}.`);
  }

  function handleAcceptRide(ride: RideRequest) {
    if (shiftStatus !== 'working') {
      setWorkNotice('Tap "Start Work & Find Passengers" first.');
      return;
    }
    setCompletedRides(prev => [...prev, ride.id]);
    setPassengersCount(prev => prev + 1);
    if (ride.isLongRide) {
      setLongRideBonusTotal(prev => prev + ride.longRideExtra);
      setWorkNotice(`Long Ride completed! +1 Passenger & +RM ${ride.longRideExtra} Long-Ride Extra!`);
    } else {
      setWorkNotice(`Ride completed (${ride.route})! +1 Passenger added.`);
    }
  }

  function handlePaySubscription() {
    setStoreSubscribed(true);
    saveJSON(SELLER_SUB_KEY, true);
    setWorkNotice('RM 10.00/month Seller Store Subscription activated! Your store is now open to all Malaysia.');
  }

  function handleAddListing(e: React.FormEvent) {
    e.preventDefault();
    if (!storeSubscribed) {
      setWorkNotice('Please pay the RM 10/month store fee first.');
      return;
    }
    const priceNum = parseFloat(itemPrice);
    if (!itemName.trim() || !itemSeller.trim() || isNaN(priceNum) || priceNum <= 0) {
      setWorkNotice('Enter a valid item name, shop name, and RM price.');
      return;
    }
    const emojiMap = { Food: '🍱', Drink: '🥤', Product: '📦' };
    const newItem: MarketItem = {
      id: `item-${Date.now()}`,
      name: itemName.trim(),
      category: itemCategory,
      price: priceNum,
      seller: itemSeller.trim(),
      state: itemState,
      emoji: emojiMap[itemCategory],
    };
    const updated = [newItem, ...items];
    setItems(updated);
    saveJSON(PRODUCTS_STORAGE_KEY, updated);
    setItemName('');
    setItemPrice('');
    setWorkNotice(`${newItem.emoji} "${newItem.name}" is now live across Malaysia!`);
  }

  return (
    <main className="pf-app">
      <header className="pf-header">
        <Brand suffix="Work" />
        <nav className="pf-nav" aria-label="Work navigation">
          <Link href="/">Customer App</Link>
          <a href="#driver-shift">Driver &amp; Rider Shift</a>
          <a href="#seller-store">Seller Store (RM 10/mo)</a>
        </nav>
        <HeaderActions />
      </header>

            <section className="pf-service-section" id="driver-shift">
        <div className="pf-section-heading">
          <div>
            <p className="pf-kicker"><Bike size={14} /> DRIVER &amp; RIDER SHIFT CONTROL</p>
            <h2>Shift Timer, Eat Breaks &amp; RM Earnings</h2>
          </div>
          <div style={{
            padding: '8px 16px', borderRadius: '999px', fontWeight: 700, fontSize: '13px',
            background: shiftStatus === 'working' ? '#dcfce7' : shiftStatus === 'break' ? '#fef3c7' : '#f3f4f6',
            color: shiftStatus === 'working' ? '#166534' : shiftStatus === 'break' ? '#92400e' : '#374151',
          }}>
            {shiftStatus === 'working' && `🟢 ON DUTY (Started ${startTime})`}
            {shiftStatus === 'break' && '🟡 ON BREAK (Home / Eating)'}
            {shiftStatus === 'stopped' && (stopTime ? `🔴 STOPPED AT ${stopTime} (Went Home)` : '⚪ OFF DUTY')}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
          <button type="button" onClick={handleStartWork} disabled={shiftStatus === 'working'} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 18px', borderRadius: '12px', border: 'none', fontWeight: 700, cursor: 'pointer', background: '#16a34a', color: '#fff', opacity: shiftStatus === 'working' ? 0.6 : 1 }}>
            <Play size={16} /> {shiftStatus === 'break' ? 'Resume Finding Passengers' : 'Start Work & Find Passengers'}
          </button>
          <button type="button" onClick={handleEatBreak} disabled={shiftStatus !== 'working'} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 18px', borderRadius: '12px', border: 'none', fontWeight: 700, cursor: 'pointer', background: '#f59e0b', color: '#fff', opacity: shiftStatus !== 'working' ? 0.5 : 1 }}>
            <Coffee size={16} /> Go Home &amp; Eat (Pause Shift)
          </button>
          <button type="button" onClick={handleStopWorkGoHome} disabled={shiftStatus === 'stopped'} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 18px', borderRadius: '12px', border: 'none', fontWeight: 700, cursor: 'pointer', background: '#d93025', color: '#fff', opacity: shiftStatus === 'stopped' ? 0.5 : 1 }}>
            <Home size={16} /> Stop Work &amp; Go Home
          </button>
        </div>

        <div className="pf-service-grid">
          <article className="pf-service-card ride-card">
            <div className="pf-service-top">
              <div className="pf-service-icon">💰</div>
              <div className="pf-card-tag">DRIVER PAYOUT &amp; GPS</div>
            </div>
            <h3>Total Pay: RM {totalPayout.toFixed(2)}</h3>
            <div style={{ padding: '10px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', marginBottom: '10px', fontSize: '13px' }}>
              <strong>{gpsStatus}</strong>
              {coords ? (
                <div>Location: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)} · Distance: <strong>{kmDriven} km</strong></div>
              ) : (
                <div>Tap "Start Work &amp; Find Passengers" and allow Location to share your live GPS with passengers.</div>
              )}
            </div>
            <p style={{ fontSize: '14px', marginBottom: '12px' }}>
              <strong>Calculation:</strong> ({passengersCount} Passengers × RM 20) × {hoursWorked} Hours
              {longRideBonusTotal > 0 ? ` + RM ${longRideBonusTotal.toFixed(2)} Long-Ride Extra` : ''}
            </p>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600 }}>
                <Users size={14} style={{ display: 'inline', marginRight: '4px' }} /> Passengers:
                <input type="number" min={0} value={passengersCount} onChange={e => setPassengersCount(Math.max(0, Number(e.target.value)))} style={{ width: '70px', marginLeft: '6px', padding: '6px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
              </label>
              <label style={{ fontSize: '13px', fontWeight: 600 }}>
                <Clock size={14} style={{ display: 'inline', marginRight: '4px' }} /> Hours:
                <input type="number" min={1} step={0.5} value={hoursWorked} onChange={e => setHoursWorked(Math.max(1, Number(e.target.value)))} style={{ width: '70px', marginLeft: '6px', padding: '6px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
              </label>
            </div>
          </article>

                    <article className="pf-service-card market-card">
            <div className="pf-service-top">
              <div className="pf-service-icon">🚘</div>
              <div className="pf-card-tag">FIND PASSENGERS (MALAYSIA)</div>
            </div>
            <h3>Available Passenger Rides</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
              {MALAYSIA_RIDES.map(ride => {
                const done = completedRides.includes(ride.id);
                return (
                  <div key={ride.id} style={{ padding: '10px 12px', borderRadius: '10px', background: '#ffffff', border: ride.isLongRide ? '1.5px solid #d93025' : '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <div>
                      <strong>{ride.passengerName} · {ride.distanceKm} km</strong>
                      {ride.isLongRide && (
                        <div style={{ display: 'inline-block', marginLeft: '6px', background: '#fee2e2', color: '#991b1b', padding: '2px 6px', borderRadius: '6px', fontSize: '11px', fontWeight: 700 }}>
                          LONG RIDE (+RM {ride.longRideExtra})
                        </div>
                      )}
                      <div style={{ fontSize: '13px', opacity: 0.85 }}>{ride.route}</div>
                    </div>
                    <button type="button" className="pf-small-cta" disabled={done} onClick={() => handleAcceptRide(ride)}>
                      {done ? <><CheckCircle2 size={14} /> Done</> : 'Pick Up'}
                    </button>
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      </section>

      <section className="pf-service-section" id="seller-store">
        <div className="pf-section-heading">
          <div>
            <p className="pf-kicker"><Store size={14} /> SELLER MARKETPLACE PORTAL</p>
            <h2>Sell Food, Drinks &amp; Products Across Malaysia</h2>
          </div>
          <div style={{
            padding: '8px 14px', borderRadius: '999px', fontWeight: 700, fontSize: '13px',
            background: storeSubscribed ? '#dcfce7' : '#fee2e2',
            color: storeSubscribed ? '#166534' : '#991b1b',
          }}>
            {storeSubscribed ? 'Store Open · RM 10/mo Paid' : 'Store Closed · RM 10/mo Required'}
          </div>
        </div>

        <div className="pf-service-grid">
          <article className="pf-service-card market-card">
            <h3>Monthly Store Fee: RM 10 / month</h3>
            <p>All SandGo sellers pay a flat <strong>RM 10.00/month</strong> fee to list food, drinks, and products across Malaysia.</p>
            {!storeSubscribed ? (
              <button type="button" className="pf-primary-button" onClick={handlePaySubscription}>
                Pay RM 10/mo &amp; Open Store <ArrowRight size={16} />
              </button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#16a34a', fontWeight: 700 }}>
                <CheckCircle2 size={18} /> Subscription Active (RM 10.00/month)
              </div>
            )}
          </article>

                    <article className="pf-service-card ride-card">
            <h3>Post Food, Drink or Product</h3>
            <form onSubmit={handleAddListing} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' }}>
              <input placeholder="Item Name (e.g. Matcha Latte, Nasi Ayam)" value={itemName} onChange={e => setItemName(e.target.value)} disabled={!storeSubscribed} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
              <div style={{ display: 'flex', gap: '8px' }}>
                <select value={itemCategory} onChange={e => setItemCategory(e.target.value as 'Food' | 'Drink' | 'Product')} disabled={!storeSubscribed} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}>
                  <option value="Food">Food</option>
                  <option value="Drink">Drink</option>
                  <option value="Product">Product</option>
                </select>
                <input type="number" step="0.10" placeholder="Price (RM)" value={itemPrice} onChange={e => setItemPrice(e.target.value)} disabled={!storeSubscribed} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input placeholder="Your Shop Name" value={itemSeller} onChange={e => setItemSeller(e.target.value)} disabled={!storeSubscribed} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                <select value={itemState} onChange={e => setItemState(e.target.value)} disabled={!storeSubscribed} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}>
                  {MALAYSIA_STATES.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <button type="submit" className="pf-small-cta" disabled={!storeSubscribed}><Plus size={15} /> Publish to Malaysia Store</button>
            </form>
          </article>
        </div>
      </section>

      {workNotice && (
        <div className="pf-notice" role="status">
          <p>{workNotice}</p>
          <button type="button" aria-label="Dismiss" onClick={() => setWorkNotice('')}>×</button>
        </div>
      )}
    </main>
  );
}

function OwnerPage() {
  const { user, isLoaded } = useUser();
  const isOwner = checkIsOwner(user, isLoaded);

  const [demoMode, setDemoMode] = useState<boolean>(() => loadJSON<boolean>(DEMO_MODE_KEY, true));
  const [demoPassword, setDemoPassword] = useState<string>(() => loadJSON<string>(DEMO_PASS_KEY, 'ethan03'));
  const [passSavedMsg, setPassSavedMsg] = useState('');

  const [demoCodes, setDemoCodes] = useState<DemoCode[]>(() => loadJSON<DemoCode[]>(DEMO_CODES_KEY, DEFAULT_DEMO_CODES));
  const [newDemoCode, setNewDemoCode] = useState('');
  const [newDemoBonus, setNewDemoBonus] = useState('');

  const [bannedUsers, setBannedUsers] = useState<BannedUser[]>(() => loadJSON<BannedUser[]>(BANNED_STORAGE_KEY, []));
  const [banInput, setBanInput] = useState('');
  const [banReason, setBanReason] = useState('Scammer / Fraudulent Activity');

  const [promos, setPromos] = useState<PromoCode[]>(() => loadJSON<PromoCode[]>(PROMO_STORAGE_KEY, DEFAULT_PROMOS));
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoAmount, setNewPromoAmount] = useState('');
  const [newPromoDesc, setNewPromoDesc] = useState('');

  function handleToggleDemoMode() {
    const next = !demoMode;
    setDemoMode(next);
    saveJSON(DEMO_MODE_KEY, next);
  }

  function handleSaveDemoPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!demoPassword.trim()) return;
    saveJSON(DEMO_PASS_KEY, demoPassword.trim());
    setPassSavedMsg('Saved!');
    setTimeout(() => setPassSavedMsg(''), 2500);
  }

  function handleResetFamilyDemo() {
    saveJSON(BANNED_STORAGE_KEY, []);
    saveJSON(PROMO_STORAGE_KEY, DEFAULT_PROMOS);
    saveJSON(PRODUCTS_STORAGE_KEY, DEFAULT_ITEMS);
    saveJSON(SELLER_SUB_KEY, false);
    saveJSON(WALLET_BALANCE_KEY, 50.0);
    saveJSON(PAYLATER_BALANCE_KEY, 200.0);
    setBannedUsers([]);
    setPromos(DEFAULT_PROMOS);
    alert('Family Demo Data reset!');
  }

  function handleCreateDemoCode(e: React.FormEvent) {
    e.preventDefault();
    const bonus = parseFloat(newDemoBonus);
    if (!newDemoCode.trim() || isNaN(bonus) || bonus <= 0) return;
    const entry: DemoCode = { code: newDemoCode.trim().toUpperCase(), bonusRM: bonus, note: `Family Bonus (+RM ${bonus.toFixed(2)})` };
    const updated = [entry, ...demoCodes];
    setDemoCodes(updated);
    saveJSON(DEMO_CODES_KEY, updated);
    setNewDemoCode('');
    setNewDemoBonus('');
  }

  function handleDeleteDemoCode(code: string) {
    const updated = demoCodes.filter(d => d.code !== code);
    setDemoCodes(updated);
    saveJSON(DEMO_CODES_KEY, updated);
  }

  function handleBanUser(e: React.FormEvent) {
    e.preventDefault();
    if (!banInput.trim()) return;
    const entry: BannedUser = { identifier: banInput.trim(), reason: banReason, date: new Date().toLocaleDateString() };
    const updated = [entry, ...bannedUsers];
    setBannedUsers(updated);
    saveJSON(BANNED_STORAGE_KEY, updated);
    setBanInput('');
  }

  function handleUnban(identifier: string) {
    const updated = bannedUsers.filter(b => b.identifier !== identifier);
    setBannedUsers(updated);
    saveJSON(BANNED_STORAGE_KEY, updated);
  }

  function handleCreatePromo(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseFloat(newPromoAmount);
    if (!newPromoCode.trim() || isNaN(amount) || amount <= 0) return;
    const promo: PromoCode = { code: newPromoCode.trim().toUpperCase(), discountRM: amount, description: newPromoDesc.trim() || `RM ${amount.toFixed(2)} Owner Discount` };
    const updated = [promo, ...promos];
    setPromos(updated);
    saveJSON(PROMO_STORAGE_KEY, updated);
    setNewPromoCode('');
    setNewPromoAmount('');
    setNewPromoDesc('');
  }

  function handleDeletePromo(code: string) {
    const updated = promos.filter(p => p.code !== code);
    setPromos(updated);
    saveJSON(PROMO_STORAGE_KEY, updated);
  }

  return (
    <main className="pf-app">
      <header className="pf-header">
        <Brand suffix="Owner" />
        <nav className="pf-nav">
          <Link href="/">Customer App</Link>
          <Link href="/work">Work &amp; Seller Hub</Link>
        </nav>
        <HeaderActions />
      </header>

      <section className="pf-service-section">
        {!isLoaded ? (
          <p>Verifying owner credentials...</p>
        ) : !isOwner ? (
          <div className="pf-service-card">
            <h2>Access Restricted</h2>
            <p>Only the verified SandGo Owner can access this panel.</p>
            <Link href="/" className="pf-card-link">Return home <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <>
            <div className="pf-section-heading">
              <div>
                <p className="pf-kicker"><Shield size={14} /> SANDGO OWNER COMMAND CENTER</p>
                <h2>Demo Mode, Security &amp; Promotions</h2>
              </div>
              <p>Verified Owner: {user?.primaryEmailAddress?.emailAddress}</p>
            </div>

            <div className="pf-service-grid">
              <article className="pf-service-card">
                <div className="pf-service-top">
                  <div className="pf-service-icon">🧪</div>
                  <div className="pf-card-tag">FAMILY DEMO LOCK</div>
                </div>
                <h3>Demo Mode: {demoMode ? 'ON 🟢' : 'OFF 🔴'}</h3>
                <p>When Demo Mode is ON, visitors must enter your secret password to play and test with your family.</p>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                  <button type="button" onClick={handleToggleDemoMode} className="pf-primary-button" style={{ background: demoMode ? '#16a34a' : '#374151' }}>
                    {demoMode ? 'ON (Tap to Turn OFF)' : 'OFF (Tap to Turn ON)'}
                  </button>
                  <button type="button" onClick={handleResetFamilyDemo} className="pf-small-cta">Reset Test Data</button>
                </div>

                <form onSubmit={handleSaveDemoPassword} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                  <input type="text" placeholder="Set Demo Password" value={demoPassword} onChange={e => setDemoPassword(e.target.value)} style={{ flex: '1 1 120px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <button type="submit" className="pf-small-cta">Save Password</button>
                  {passSavedMsg && <p style={{ color: '#16a34a', fontSize: '12px', fontWeight: 700 }}>{passSavedMsg}</p>}
                </form>

                <form onSubmit={handleCreateDemoCode} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #e5e7eb' }}>
                  <input placeholder="Demo Code (e.g. PLAY500)" value={newDemoCode} onChange={e => setNewDemoCode(e.target.value)} style={{ flex: '1 1 120px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <input type="number" placeholder="Free RM" value={newDemoBonus} onChange={e => setNewDemoBonus(e.target.value)} style={{ width: '90px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <button type="submit" className="pf-small-cta">+ Demo Code</button>
                </form>

                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {demoCodes.map(d => (
                    <div key={d.code} style={{ padding: '6px 10px', background: '#fffbeb', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                      <div><strong>{d.code}</strong> (+RM {d.bonusRM.toFixed(2)})</div>
                      <button type="button" onClick={() => handleDeleteDemoCode(d.code)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>×</button>
                    </div>
                  ))}
                </div>
              </article>

              <article className="pf-service-card ride-card">
                <div className="pf-service-top">
                  <div className="pf-service-icon"><Ban size={24} color="#d93025" /></div>
                  <div className="pf-card-tag">SECURITY · BAN TOOL</div>
                </div>
                <h3>Ban Scammer or Hacker</h3>
                <form onSubmit={handleBanUser} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                  <input placeholder="Scammer Email or Username" value={banInput} onChange={e => setBanInput(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <select value={banReason} onChange={e => setBanReason(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}>
                    <option value="Scammer / Fraudulent Activity">Scammer / Fraudulent Activity</option>
                    <option value="Hacker / Unauthorized Access">Hacker / Unauthorized Access</option>
                    <option value="Fake Seller / Non-Delivery">Fake Seller / Non-Delivery</option>
                  </select>
                  <button type="submit" className="pf-primary-button" style={{ background: '#d93025' }}><Ban size={16} /> Ban Account</button>
                </form>
                {bannedUsers.map(b => (
                  <div key={b.identifier} style={{ marginTop: '8px', padding: '6px 10px', background: '#fff', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <div><strong>{b.identifier}</strong> ({b.reason})</div>
                    <button type="button" onClick={() => handleUnban(b.identifier)} style={{ color: '#d93025', border: 'none', background: 'none', cursor: 'pointer', fontWeight: 700 }}>Unban</button>
                  </div>
                ))}
              </article>

                            <article className="pf-service-card market-card">
                <div className="pf-service-top">
                  <div className="pf-service-icon"><Tag size={24} color="#16a34a" /></div>
                  <div className="pf-card-tag">OWNER DISCOUNTS</div>
                </div>
                <h3>Create Official Discount Code</h3>
                <p>Only you as the Owner can create RM discount vouchers for customers.</p>
                <form onSubmit={handleCreatePromo} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                  <input placeholder="Promo Code (e.g. MERDEKA10)" value={newPromoCode} onChange={e => setNewPromoCode(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <input type="number" step="0.50" placeholder="Discount Amount in RM (e.g. 10)" value={newPromoAmount} onChange={e => setNewPromoAmount(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <input placeholder="Description" value={newPromoDesc} onChange={e => setNewPromoDesc(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <button type="submit" className="pf-small-cta"><Plus size={16} /> Publish Discount Code</button>
                </form>
                <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {promos.map(p => (
                    <div key={p.code} style={{ padding: '6px 10px', background: '#fff', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                      <div><strong>{p.code}</strong> (-RM {p.discountRM.toFixed(2)}) · {p.description}</div>
                      <button type="button" onClick={() => handleDeletePromo(p.code)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><Trash2 size={15} /></button>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function RememberedSignIn() {
  const { user, isLoaded } = useUser();
  const [remember, setRemember] = useState(rememberedPreference);
  const [identifier] = useState(rememberedIdentifier);
  useEffect(() => {
    try {
      localStorage.setItem(REMEMBER_ENABLED_KEY, String(remember));
      if (!remember) localStorage.removeItem(REMEMBER_KEY);
    } catch { /* optional */ }
  }, [remember]);
  useEffect(() => {
    if (!isLoaded || !user || !remember) return;
    const value = user.primaryEmailAddress?.emailAddress || user.username;
    if (value) try { localStorage.setItem(REMEMBER_KEY, value); } catch { /* optional */ }
  }, [isLoaded, remember, user]);
  return (
    <div className="pf-auth-widget">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} forceRedirectUrl={`${basePath || '/'}`} initialValues={identifier ? { identifier } : undefined} />
      <label className="pf-remember">
        <input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />
        <p style={{ display: 'inline', marginLeft: '6px' }}>Remember my email or username</p>
      </label>
    </div>
  );
}

function AuthLayout({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  return (
    <main className="pf-auth-page">
      <section className="pf-auth-aside">
        <Brand />
        <div className="pf-auth-promo">
          <p className="pf-kicker">SANDGO MALAYSIA</p>
          <h1>Your country,<br /><em>in good hands.</em></h1>
          <p>One account for rides, food, drinks, and local shops across Malaysia.</p>
        </div>
      </section>
      <section className="pf-auth-main">
        <div className="pf-auth-heading">
          <h2>{mode === 'sign-in' ? 'Sign in to SandGo' : 'Create your account'}</h2>
        </div>
        {mode === 'sign-in' ? <RememberedSignIn /> : <div className="pf-auth-widget"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} forceRedirectUrl={`${basePath || '/'}`} /></div>}
      </section>
    </main>
  );
}

export default function App() {
  const key = publishableKey || publishableKeyFromHost(window.location.hostname);
  return (
    <ClerkProvider publishableKey={key}>
      <BannedGuard>
        <Router base={basePath}>
          <Switch>
            <Route path="/sign-in">{() => <AuthLayout mode="sign-in" />}</Route>
            <Route path="/sign-up">{() => <AuthLayout mode="sign-up" />}</Route>
            <Route path="/work">{() => <WorkPage />}</Route>
            <Route path="/work/">{() => <WorkPage />}</Route>
            <Route path="/owner">{() => <OwnerPage />}</Route>
            <Route path="/">{() => <HomePage />}</Route>
            <Route>{() => <HomePage />}</Route>
          </Switch>
        </Router>
      </BannedGuard>
    </ClerkProvider>
  );
}
