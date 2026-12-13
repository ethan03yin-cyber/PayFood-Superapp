import { useEffect, useState } from 'react';
import { ClerkProvider, SignIn, SignUp, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, MapPin, Search, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { Link, Route, Router, Switch } from 'wouter';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const REMEMBER_KEY = 'sandgo.remembered-identifier';
const REMEMBER_ENABLED_KEY = 'sandgo.remember-identifier-enabled';

const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
const DISPLAY_NAME = 'SandGo';

if (typeof document !== 'undefined') {
  document.title = isMobile
    ? 'SandGo'
    : 'SandGo (Enjoy future life, enjoy craving, even foods)';
}

function rememberedIdentifier() {
  try { return window.localStorage.getItem(REMEMBER_KEY) || ''; } catch { return ''; }
}
function rememberedPreference() {
  try { return window.localStorage.getItem(REMEMBER_ENABLED_KEY) === 'true'; } catch { return false; }
}

function Brand() {
  return (
    <Link href="/" className="pf-brand" aria-label="SandGo home">
      <span className="pf-brand-mark"><ArrowDownLeft size={22} strokeWidth={2.8} /></span>
      <span>{DISPLAY_NAME}<span className="pf-brand-period">.</span></span>
    </Link>
  );
}

function HomePage() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  return (
    <main className="pf-app">
      <header className="pf-header">
        <Brand />
        <nav className="pf-nav" aria-label="Main navigation">
          <a href="#services">Services</a>
          <a href="#marketplace">Marketplace</a>
          <a href="#how">How it works</a>
        </nav>
        <div className="pf-header-actions">
          {isLoaded && user ? (
            <>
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
      </header>
      <section className="pf-hero">
        <div className="pf-hero-copy">
          <span className="pf-kicker"><Sparkles size={14}/> YOUR EVERYDAY, MADE EASIER</span>
          <h1>More of your day.<br/><em>All in one place.</em></h1>
          <p>Get where you’re going, find something delicious, and shop the neighbourhood—all with SandGo.</p>
          <div className="pf-search">
            <MapPin size={18}/>
            <input
              aria-label="Search a place or product"
              placeholder="Where to, or what are you looking for?"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
            <button
              type="button"
              aria-label="Search"
              onClick={() => setNotice(query ? `Searching SandGo for “${query}” — live search is coming soon.` : 'Enter a destination or product to search.')}
            >
              <Search size={18}/>
            </button>
          </div>
          <div className="pf-trust"><ShieldCheck size={16}/> Made for your local community <span>·</span> Kuala Lumpur</div>
        </div>
        <div className="pf-hero-art" role="img" aria-label="A driver on a city street with a SandGo delivery bag">
          <div className="pf-art-image"/>
          <div className="pf-float-card pf-float-ride">
            <span className="pf-float-icon ride-icon">🚗</span>
            <span><b>Your ride is closer</b><small>Book a ride in a few taps</small></span>
            <ArrowUpRight size={17}/>
          </div>
          <div className="pf-float-card pf-float-food">
            <span className="pf-float-icon food-icon">🥡</span>
            <span><b>Something good, nearby</b><small>Shop local favourites</small></span>
          </div>
          <span className="pf-art-badge">ONE APP. MORE POSSIBILITIES.</span>
        </div>
      </section>
      <section className="pf-service-section" id="services">
        <div className="pf-section-heading">
          <div>
            <span className="pf-kicker">PICK YOUR NEXT MOVE</span>
            <h2>What can we help with?</h2>
          </div>
          <p>Everyday essentials, all together.</p>
        </div>
        <div className="pf-service-grid">
          <article className="pf-service-card ride-card">
            <div className="pf-service-top">
              <span className="pf-service-icon">🚘</span>
              <span className="pf-card-tag">GET THERE</span>
            </div>
            <h3>Book a ride</h3>
            <p>Set your pickup and destination. Find the ride that fits your day.</p>
            <a className="pf-card-link" href="https://google.com" target="_blank" rel="noreferrer">Plan a ride <ArrowRight size={16}/></a>
            <div className="pf-card-illustration ride-illustration" aria-hidden="true"><span>✦</span><b>GO</b></div>
          </article>
          <article className="pf-service-card market-card" id="marketplace">
            <div className="pf-service-top">
              <span className="pf-service-icon">🛍️</span>
              <span className="pf-card-tag">SHOP LOCAL</span>
            </div>
            <h3>Explore the marketplace</h3>
            <p>Discover food, everyday products, and great finds from local sellers.</p>
            <button
              className="pf-card-link"
              type="button"
              onClick={() => setNotice('The SandGo marketplace is coming soon. Sign up to hear when local shops join.')}
            >
              Explore products <ArrowRight size={16}/>
            </button>
            <div className="pf-product-stack" aria-hidden="true"><span>🥭</span><span>🍜</span><span>🌿</span></div>
          </article>
        </div>
      </section>
      <section className="pf-how" id="how">
        <div className="pf-how-icon"><Wallet size={23}/></div>
        <div>
          <span className="pf-kicker">SIMPLE FROM THE START</span>
          <h2>One app for the little things that move your day.</h2>
          <p>Choose a service, share where you are, and let SandGo bring the next step together.</p>
        </div>
        <Link href="/sign-up" className="pf-primary-button">Get started <ArrowRight size={17}/></Link>
      </section>
      <footer className="pf-footer">
        <Brand/>
        <span>Rides, local finds, and more—made for your day.</span>
        <a href="/work/">Work with SandGo <ArrowUpRight size={14}/></a>
      </footer>
      {notice && (
        <div className="pf-notice" role="status">
          {notice}
          <button type="button" aria-label="Dismiss" onClick={() => setNotice('')}>×</button>
        </div>
      )}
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
    } catch { /* Storage is optional; authentication must still work. */ }
  }, [remember]);
  useEffect(() => {
    if (!isLoaded || !user || !remember) return;
    const value = user.primaryEmailAddress?.emailAddress || user.username;
    if (!value) return;
    try { localStorage.setItem(REMEMBER_KEY, value); } catch { /* Optional convenience only. */ }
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
        <input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)}/>
        <span>Remember my email or username on this device</span>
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
          <span className="pf-kicker">SANDGO</span>
          <h1>Your city,<br /><em>in good hands.</em></h1>
          <p>One account for rides, meals, and local finds that make your day easier.</p>
          <div className="pf-auth-perks">
            <span><span>🚗</span> Ride around town</span>
            <span><span>🛍️</span> Shop neighbourhood finds</span>
          </div>
        </div>
        <span className="pf-auth-footnote">MADE FOR YOUR EVERYDAY</span>
      </section>
      <section className="pf-auth-main">
        <div className="pf-auth-mobile-brand"><Brand /></div>
        <div className="pf-auth-heading">
          <span className="pf-kicker">{mode === 'sign-in' ? 'WELCOME BACK' : 'JOIN SANDGO'}</span>
          <h2>{mode === 'sign-in' ? 'Sign in to SandGo' : 'Create your account'}</h2>
          <p>{mode === 'sign-in' ? 'Your next trip or local favourite is just ahead.' : 'One account brings your everyday services together.'}</p>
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
      <Router base={basePath}>
        <Switch>
          <Route path="/sign-in">{() => <AuthLayout mode="sign-in" />}</Route>
          <Route path="/sign-up">{() => <AuthLayout mode="sign-up" />}</Route>
          <Route path="/">{() => <HomePage />}</Route>
          <Route>{() => <HomePage />}</Route>
        </Switch>
      </Router>
    </ClerkProvider>
  );
}
