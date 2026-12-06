import { useEffect, useState } from 'react';
import { SignIn, useUser } from '@clerk/react';

const REMEMBER_IDENTIFIER_KEY = 'payfood.remembered-identifier';
const REMEMBER_ENABLED_KEY = 'payfood.remember-identifier-enabled';

function getRememberedIdentifier() {
  try {
    return window.localStorage.getItem(REMEMBER_IDENTIFIER_KEY) ?? '';
  } catch {
    return '';
  }
}

function getRememberPreference() {
  try {
    return window.localStorage.getItem(REMEMBER_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Clerk sign-in with an optional username/email-only remember preference. */
export default function RememberedSignIn({ path, signUpUrl }: { path: string; signUpUrl: string }) {
  const { user, isLoaded } = useUser();
  const [rememberIdentifier, setRememberIdentifier] = useState(getRememberPreference);
  const [identifier] = useState(getRememberedIdentifier);

  useEffect(() => {
    try {
      window.localStorage.setItem(REMEMBER_ENABLED_KEY, String(rememberIdentifier));
      if (!rememberIdentifier) window.localStorage.removeItem(REMEMBER_IDENTIFIER_KEY);
    } catch {
      // Storage may be disabled; sign-in still works normally.
    }
  }, [rememberIdentifier]);

  useEffect(() => {
    if (!isLoaded || !user || !rememberIdentifier) return;
    const identifierToRemember = user.primaryEmailAddress?.emailAddress || user.username;
    if (!identifierToRemember) return;
    try {
      window.localStorage.setItem(REMEMBER_IDENTIFIER_KEY, identifierToRemember);
    } catch {
      // Storage may be disabled; never block authentication for this convenience.
    }
  }, [isLoaded, rememberIdentifier, user]);

  return (
    <div className="remembered-sign-in">
      <SignIn
        routing="path"
        path={path}
        signUpUrl={signUpUrl}
        initialValues={identifier ? { identifier } : undefined}
      />
      <label className="remember-identifier-control">
        <input
          type="checkbox"
          checked={rememberIdentifier}
          onChange={(event) => setRememberIdentifier(event.target.checked)}
        />
        <span>Remember my email or username on this device</span>
      </label>
      <p className="remember-identifier-note">Only your email or username is remembered—not your password. After signing out, you’ll need to authenticate again.</p>
    </div>
  );
}
