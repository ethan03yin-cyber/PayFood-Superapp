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

const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
const DISPLAY_NAME = 'SandGo';

if (typeof document !== 'undefined') {
  document.title = isMobile
    ? 'SandGo'
    : 'SandGo (Enjoy future life, enjoy craving, even foods)';
}

type BannedUser = { identifier: string; reason: string; date: string };
type PromoCode = { code: string; discountRM: number; description: string };
type MarketItem = {
  id: string;
  name: string;
  category: 'Food' | 'Drink' | 'Product';
  price: number;
  seller: string;
  state: string;
  emoji: string;
};
type RideRequest = {
  id: string;
  passengerName: string;
  route: string;
  distanceKm: number;
  isLongRide: boolean;
  longRideExtra: number;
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

function rememberedIdentifier() {
  try { return window.localStorage.getItem(REMEMBER_KEY) || ''; } catch { return ''; }
}
function rememberedPreference() {
  try { return window.localStorage.getItem(REMEMBER_ENABLED_KEY) === 'true'; } catch { return false; }
}

function Brand({ suffix = '' }: { suffix?: string }) {
  return (
    <Link href="/" className="pf-brand" aria-label="SandGo home">
      <span className="pf-brand-mark"><ArrowDownLeft size={22} strokeWidth={2.8} /></span>
      <span>{DISPLAY_NAME}{suffix ? ` ${suffix}` : ''}</span>
    </Link>
  );
}

function HeaderActions() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const isOwner = isLoaded && user?.publicMetadata?.role === 'owner';

  return (
    <div className="pf-header-actions">
      {isLoaded && user ? (
        <>
          {isOwner && (
            <Link
              href="/owner"
              style={{
                background: '#d93025',
                color: '#ffffff',
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 700,
                textDecoration: 'none',
                letterSpacing: '0.04em',
              }}
            >
              OWNER PANEL
            </Link>
          )}
          <span className="pf-greeting">Hi, {user.firstName || user.username || 'there'}</span>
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

  if (isLoaded && user) {
    const email = (user.primaryEmailAddress?.emailAddress || '').toLowerCase();
    const username = (user.username || '').toLowerCase();
    const isOwner = user.publicMetadata?.role === 'owner';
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
            <p style={{ fontSize: '13px', opacity: 0.8 }}>Reason: {match.reason || 'Violation of SandGo safety rules (Scam/Hack)'}</p>
            <button
              type="button"
              className="pf-primary-button"
              style={{ marginTop: '16px' }}
              onClick={() => signOut({ redirectUrl: basePath || '/' })}
            >
              Sign out
            </button>
          </div>
        </main>
      );
    }
  }
  return <>{children}</>;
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

  const items = loadJSON<MarketItem[]>(PRODUCTS_STORAGE_KEY, DEFAULT_ITEMS);
  const promos = loadJSON<PromoCode[]>(PROMO_STORAGE_KEY, DEFAULT_PROMOS);

  const filteredItems = items.filter(item => {
    const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
    const matchesSearch = !query || item.name.toLowerCase().includes(query.toLowerCase()) || item.state.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesSearch;
  });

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
    setNotice(`Ordered ${item.emoji} ${item.name} (${item.state}) for RM ${finalPrice.toFixed(2)}${discount > 0 ? ` (Saved RM ${discount.toFixed(2)}!)` : ''}!`);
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

      <section className="pf-hero">
        <div className="pf-hero-copy">
          <span className="pf-kicker"><Sparkles size={14}/> ALL OF MALAYSIA IN ONE APP</span>
          <h1>Rides, food, drinks &amp; local shops.<br/><em>Across every state.</em></h1>
          <p>Travel anywhere in Malaysia, order hot meals and drinks, or shop local products—all in SandGo.</p>
          <div className="pf-search">
            <MapPin size={18}/>
            <input
              aria-label="Search food, drink, product, or state"
              placeholder="Search Nasi Lemak, Teh Tarik, Penang, KL..."
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
            <button
              type="button"
              aria-label="Search"
              onClick={() => setNotice(query ? `Showing results for “${query}” across Malaysia.` : 'Type a food, drink, product, or state to search.')}
            >
              <Search size={18}/>
            </button>
          </div>
          <div className="pf-trust"><ShieldCheck size={16}/> Nationwide Coverage <span>·</span> 13 States &amp; 3 Federal Territories (RM)</div>
        </div>

        <div className="pf-hero-art" role="img" aria-label="SandGo Malaysia Super-App">
          <div className="pf-art-image"/>
          <div className="pf-float-card pf-float-ride">
            <span className="pf-float-icon ride-icon">🚗</span>
            <span><b>Malaysia-Wide Rides</b><small>KL, PJ, Penang, JB, Sabah &amp; Sarawak</small></span>
            <ArrowUpRight size={17}/>
          </div>
          <div className="pf-float-card pf-float-food">
            <span className="pf-float-icon food-icon">🧋</span>
            <span><b>Food, Drinks &amp; Products</b><small>Order from verified RM 10/mo sellers</small></span>
          </div>
          <span className="pf-art-badge">100% MALAYSIA SUPER-APP</span>
        </div>
      </section>

      <section className="pf-service-section" id="rides">
        <div className="pf-section-heading">
          <div>
            <span className="pf-kicker">BOOK A RIDE ANYWHERE IN MALAYSIA</span>
            <h2>Where are you heading today?</h2>
          </div>
          <select
            value={selectedState}
            onChange={e => setSelectedState(e.target.value)}
            style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid #d1d5db', fontWeight: 600 }}
          >
            {MALAYSIA_STATES.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>

        <div className="pf-service-card ride-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <input
            placeholder={`Pickup point in ${selectedState}`}
            value={pickup}
            onChange={e => setPickup(e.target.value)}
            style={{ flex: '1 1 180px', padding: '12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
          />
          <input
            placeholder="Destination (Airport, Mall, Outstation...)"
            value={dropoff}
            onChange={e => setDropoff(e.target.value)}
            style={{ flex: '1 1 180px', padding: '12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
          />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={isLongDistance}
              onChange={e => setIsLongDistance(e.target.checked)}
            />
            Long-Distance / Outstation Ride (+RM 150)
          </label>
          <button
            type="button"
            className="pf-primary-button"
            onClick={() => {
              if (!pickup || !dropoff) {
                setNotice('Please enter both pickup and destination to book a Malaysia ride.');
              } else {
                const discount = appliedPromo ? appliedPromo.discountRM : 0;
                const baseFare = isLongDistance ? 170 : 20;
                const estFare = Math.max(5, baseFare - discount);
                setNotice(`${isLongDistance ? 'Long-Distance ' : ''}Ride requested in ${selectedState}: ${pickup} → ${dropoff} (Fare: RM ${estFare.toFixed(2)})!`);
              }
            }}
          >
            Book Ride <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <section className="pf-service-section" id="marketplace">
        <div className="pf-section-heading">
          <div>
            <span className="pf-kicker">FOOD, DRINKS &amp; PRODUCTS</span>
            <h2>Shop Across Malaysia</h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(['All', 'Food', 'Drink', 'Product'] as const).map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '999px',
                  border: '1px solid #d1d5db',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: categoryFilter === cat ? '#d93025' : '#ffffff',
                  color: categoryFilter === cat ? '#ffffff' : '#111827',
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '18px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Tag size={16} />
          <input
            placeholder="Enter Owner Promo Code (e.g. SANDGO5)"
            value={promoInput}
            onChange={e => setPromoInput(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
          />
          <button type="button" className="pf-small-cta" onClick={handleApplyPromo}>Apply Discount</button>
          {appliedPromo && (
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#16a34a' }}>
              Active: {appliedPromo.code} (-RM {appliedPromo.discountRM.toFixed(2)})
            </span>
          )}
        </div>

        <div className="pf-service-grid">
          {filteredItems.map(item => (
            <article key={item.id} className="pf-service-card market-card">
              <div className="pf-service-top">
                <span className="pf-service-icon">{item.emoji}</span>
                <span className="pf-card-tag">{item.category.toUpperCase()} · {item.state}</span>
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

      <section className="pf-how" id="how">
        <div className="pf-how-icon"><Store size={23}/></div>
        <div>
          <span className="pf-kicker">SELL OR DRIVE ON SANDGO</span>
          <h2>Open your store for RM 10/month, or drive &amp; earn daily.</h2>
          <p>Sell food, drinks, or products to customers across all Malaysian states, or start a driver/rider shift anytime.</p>
        </div>
        <Link href="/work" className="pf-primary-button">Open Work &amp; Seller Hub <ArrowRight size={17}/></Link>
      </section>

            <footer className="pf-footer">
        <Brand />
        <p>Rides, food, drinks &amp; local finds across Malaysia.</p>
        <Link href="/work">Work &amp; Seller Hub <ArrowUpRight size={14} /></Link>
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

  const basePassengerPay = passengersCount * 20;
  const totalPayout = (basePassengerPay * Math.max(1, hoursWorked)) + longRideBonusTotal;

  useEffect(() => {
    if (shiftStatus !== 'working') return;
    const timer = setInterval(() => {
      setHoursWorked(prev => Number((prev + 0.02).toFixed(2)));
    }, 60000);
    return () => clearInterval(timer);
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
    setWorkNotice(`You are now ON DUTY (Started at ${startTime || now}). Finding passengers across Malaysia!`);
  }

  function handleEatBreak() {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setShiftStatus('break');
    setWorkNotice(`Break started at ${now}. Go home and eat! Your ${passengersCount} passengers & ${hoursWorked} hrs are saved.`);
  }

  function handleStopWorkGoHome() {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setShiftStatus('stopped');
    setStopTime(now);
    setWorkNotice(`Shift stopped at ${now}. Go home safely! Total payout: RM ${totalPayout.toFixed(2)}.`);
  }

  function handleAcceptRide(ride: RideRequest) {
    if (shiftStatus !== 'working') {
      setWorkNotice('Tap "Start Work & Find Passengers" first before picking up passengers.');
      return;
    }
    setCompletedRides(prev => [...prev, ride.id]);
    setPassengersCount(prev => prev + 1);
    if (ride.isLongRide) {
      setLongRideBonusTotal(prev => prev + ride.longRideExtra);
      setWorkNotice(`Long Ride completed (${ride.route})! +1 Passenger & +RM ${ride.longRideExtra} Long-Ride Extra!`);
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
      setWorkNotice('Please pay the RM 10/month store fee first to keep your store open.');
      return;
    }
    const priceNum = parseFloat(itemPrice);
    if (!itemName.trim() || !itemSeller.trim() || isNaN(priceNum) || priceNum <= 0) {
      setWorkNotice('Please enter a valid item name, shop name, and RM price.');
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
    setWorkNotice(`${newItem.emoji} "${newItem.name}" is now live across Malaysia in the SandGo Marketplace!`);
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
              <div className="pf-card-tag">DRIVER PAYOUT</div>
            </div>
            <h3>Total Pay: RM {totalPayout.toFixed(2)}</h3>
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
                  <div
                    key={ride.id}
                    style={{
                      padding: '10px 12px', borderRadius: '10px', background: '#ffffff',
                      border: ride.isLongRide ? '1.5px solid #d93025' : '1px solid #e5e7eb',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px'
                    }}
                  >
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
  const isOwner = isLoaded && user?.publicMetadata?.role === 'owner';

  const [bannedUsers, setBannedUsers] = useState<BannedUser[]>(() => loadJSON<BannedUser[]>(BANNED_STORAGE_KEY, []));
  const [banInput, setBanInput] = useState('');
  const [banReason, setBanReason] = useState('Scammer / Fraudulent Activity');

  const [promos, setPromos] = useState<PromoCode[]>(() => loadJSON<PromoCode[]>(PROMO_STORAGE_KEY, DEFAULT_PROMOS));
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoAmount, setNewPromoAmount] = useState('');
  const [newPromoDesc, setNewPromoDesc] = useState('');

  function handleBanUser(e: React.FormEvent) {
    e.preventDefault();
    if (!banInput.trim()) return;
    const entry: BannedUser = {
      identifier: banInput.trim(),
      reason: banReason.trim() || 'Scammer / Hacker',
      date: new Date().toLocaleDateString(),
    };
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
    const promo: PromoCode = {
      code: newPromoCode.trim().toUpperCase(),
      discountRM: amount,
      description: newPromoDesc.trim() || `RM ${amount.toFixed(2)} Owner Special Discount`,
    };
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
            <p>Only the verified SandGo Owner can access the Ban Tool and Discount Creator.</p>
            <Link href="/" className="pf-card-link">Return home <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <>
            <div className="pf-section-heading">
              <div>
                <p className="pf-kicker"><Shield size={14} /> SANDGO OWNER COMMAND CENTER</p>
                <h2>Owner Security &amp; Promotions</h2>
              </div>
              <p>Verified Owner: {user?.primaryEmailAddress?.emailAddress}</p>
            </div>

            <div className="pf-service-grid">
              <article className="pf-service-card ride-card">
                <div className="pf-service-top">
                  <div className="pf-service-icon"><Ban size={24} color="#d93025" /></div>
                  <div className="pf-card-tag">SECURITY · BAN TOOL</div>
                </div>
                <h3>Ban Scammer or Hacker</h3>
                <p>Block malicious accounts from using SandGo across Malaysia.</p>
                <form onSubmit={handleBanUser} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                  <input placeholder="Scammer Email or Username" value={banInput} onChange={e => setBanInput(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <select value={banReason} onChange={e => setBanReason(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}>
                    <option value="Scammer / Fraudulent Activity">Scammer / Fraudulent Activity</option>
                    <option value="Hacker / Unauthorized Access">Hacker / Unauthorized Access</option>
                    <option value="Fake Seller / Non-Delivery">Fake Seller / Non-Delivery</option>
                    <option value="Unpaid RM 10/mo Seller Fee">Unpaid RM 10/mo Seller Fee</option>
                  </select>
                  <button type="submit" className="pf-primary-button" style={{ background: '#d93025' }}>
                    <Ban size={16} /> Ban Account Immediately
                  </button>
                </form>

                {bannedUsers.length > 0 && (
                  <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <strong>Banned List ({bannedUsers.length}):</strong>
                    {bannedUsers.map(b => (
                      <div key={b.identifier} style={{ padding: '8px 12px', background: '#fff', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                        <div><strong>{b.identifier}</strong> — {b.reason}</div>
                        <button type="button" onClick={() => handleUnban(b.identifier)} style={{ color: '#d93025', border: 'none', background: 'none', cursor: 'pointer', fontWeight: 700 }}>Unban</button>
                      </div>
                    ))}
                  </div>
                )}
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
                  <input placeholder="Description (e.g. RM 10 off Malaysia rides & food)" value={newPromoDesc} onChange={e => setNewPromoDesc(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }} />
                  <button type="submit" className="pf-small-cta"><Plus size={16} /> Publish Discount Code</button>
                </form>

                <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <strong>Active Owner Promos ({promos.length}):</strong>
                  {promos.map(p => (
                    <div key={p.code} style={{ padding: '8px 12px', background: '#fff', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                      <div><strong>{p.code}</strong> (-RM {p.discountRM.toFixed(2)}) · {p.description}</div>
                      <button type="button" onClick={() => handleDeletePromo(p.code)} aria-label="Delete promo" style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#6b7280' }}><Trash2 size={15} /></button>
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
    } catch { /* Storage is optional */ }
  }, [remember]);
  useEffect(() => {
    if (!isLoaded || !user || !remember) return;
    const value = user.primaryEmailAddress?.emailAddress || user.username;
    if (!value) return;
    try { localStorage.setItem(REMEMBER_KEY, value); } catch { /* Optional */ }
  }, [isLoaded, remember, user]);
  return (
    <div className="pf-auth-widget">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        initialValues={identifier ? { identifier } : undefined}
      />
      <label className="pf-remember">
        <input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />
        <p style={{ display: 'inline', marginLeft: '6px' }}>Remember my email or username on this device</p>
      </label>
      <p className="pf-privacy-note">Only your email or username is remembered—not your password. After signing out, you’ll need to authenticate again.</p>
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
          <div className="pf-auth-perks">
            <div>🚗 Ride across Malaysia</div>
            <div>🧋 Order food, drinks &amp; products</div>
          </div>
        </div>
        <p className="pf-auth-footnote">MADE FOR MALAYSIA</p>
      </section>
      <section className="pf-auth-main">
        <div className="pf-auth-mobile-brand"><Brand /></div>
        <div className="pf-auth-heading">
          <p className="pf-kicker">{mode === 'sign-in' ? 'WELCOME BACK' : 'JOIN SANDGO'}</p>
          <h2>{mode === 'sign-in' ? 'Sign in to SandGo' : 'Create your account'}</h2>
          <p>{mode === 'sign-in' ? 'Your next ride or meal across Malaysia is ready.' : 'One account brings rides, food, drinks & shopping together.'}</p>
        </div>
        {mode === 'sign-in' ? (
          <RememberedSignIn />
        ) : (
          <div className="pf-auth-widget">
            <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
            <p className="pf-privacy-note">Your account is protected by secure authentication.</p>
          </div>
        )}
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
