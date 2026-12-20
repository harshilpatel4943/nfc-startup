export function readAuthCallback(href: string) {
  const url = new URL(href);
  const hash = new URLSearchParams(url.hash.slice(1));
  const value = (key: string) => hash.get(key) ?? url.searchParams.get(key);
  const hasError = Boolean(value('error') || value('error_code'));
  return {
    isCallback: hasError || Boolean(value('access_token') || value('code')) || ['recovery', 'invite'].includes(value('type') ?? ''),
    error: hasError ? (value('error_code') === 'otp_expired'
      ? 'This email link has expired or has already been used. Request a fresh link below and open the newest email.'
      : 'This email link could not be verified. Request a fresh password reset link below.') : '',
  };
}

// Capture before the Auth SDK consumes and clears the URL fragment.
export const authCallback = readAuthCallback(window.location.href);

export function passwordResetRedirect(origin: string, restaurant: string) {
  const url = new URL('/auth', origin);
  url.searchParams.set('restaurant', restaurant);
  return url.href;
}
