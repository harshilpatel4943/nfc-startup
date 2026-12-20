import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { authCallback, passwordResetRedirect } from './lib/authCallback';
import { getPageRestaurantSlug } from './lib/restaurantCloud';

export function PasswordSetup() {
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [linkError, setLinkError] = useState(authCallback.error);
  const signInUrl = '/admin?restaurant=' + encodeURIComponent(getPageRestaurantSlug());
  const redirectTo = passwordResetRedirect(window.location.origin, getPageRestaurantSlug());

  useEffect(() => {
    const client = supabase;
    if (!client) { setError('The account service is not configured.'); setReady(true); return; }
    if (authCallback.error) { setReady(true); return; }
    let current = true;
    const checkLink = async () => {
      try {
        const initialized = await client.auth.initialize();
        if (initialized.error) throw initialized.error;
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        if (current) setHasSession(Boolean(data.session));
      } catch {
        if (current) setLinkError('This email link could not be verified. Request a fresh link below.');
      } finally { if (current) setReady(true); }
    };
    void checkLink();
    const { data } = client.auth.onAuthStateChange((event) => {
      if (current && event === 'SIGNED_OUT') setHasSession(false);
    });
    return () => { current = false; data.subscription.unsubscribe(); };
  }, []);

  const requestReset = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || busy || notice) return;
    setBusy(true); setError('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (error) throw error;
      setNotice('If an account exists, a new link has been sent. Open only the newest password reset email.' + (['localhost', '127.0.0.1'].includes(window.location.hostname) ? ' Open it on this computer while the local app is running.' : ''));
    } catch { setError('Could not send the reset email. Please wait a moment and try again.'); }
    finally { setBusy(false); }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || busy || !hasSession || linkError) return;
    if (password.length < 12) { setError('Use at least 12 characters.'); return; }
    if (password !== confirmation) { setError('The passwords do not match.'); return; }
    setBusy(true); setError('');
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.rpc('accept_restaurant_invite');
      window.location.assign(signInUrl);
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not save your password.'); }
    finally { setBusy(false); }
  };
  const fieldStyle = { width:'100%', minHeight:46, border:'1px solid #4c6259', borderRadius:8, padding:'10px 12px', background:'#17221e', color:'#f2efe8', boxSizing:'border-box' as const };
  const buttonStyle = { minHeight:46, border:0, borderRadius:8, background:'#acd3c1', color:'#11251c', fontWeight:600, cursor:'pointer', padding:'10px 16px' };
  return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#101a16',color:'#f2efe8',padding:24,fontFamily:'system-ui'}}>
    <section style={{width:'100%',maxWidth:420,padding:28,border:'1px solid #344b40',borderRadius:16,background:'#202b26'}}>
      <h1 style={{marginTop:0}}>{linkError || (ready && !hasSession) ? 'Request a new password link' : 'Set your password'}</h1>
      {!ready ? <p role="status">Checking your setup link…</p> : linkError || !hasSession ? <>
        <p role="status">{linkError || 'Open the link in your invitation or password reset email. You can request a fresh reset link here.'}</p>
        <form onSubmit={requestReset} style={{display:'grid',gap:16,margin:'20px 0'}}>
          <label>Admin email<input style={fieldStyle} type="email" autoComplete="email" required value={email} onChange={e => { setEmail(e.target.value); setNotice(''); }} /></label>
          <button style={buttonStyle} disabled={busy || Boolean(notice) || !supabase}>{busy ? 'Sending…' : notice ? 'Reset link sent' : 'Send new reset link'}</button>
        </form>
        {notice && <p role="status">{notice}</p>}
        <a style={{color:'#b8dccb'}} href={signInUrl}>Return to sign in</a>
      </> : <form onSubmit={submit} style={{display:'grid',gap:16}}>
        <p>Choose a password of at least 12 characters for your account.</p>
        <label>New password<input style={fieldStyle} type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e => setPassword(e.target.value)} /></label>
        <label>Confirm password<input style={fieldStyle} type="password" autoComplete="new-password" minLength={12} required value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>
        <button style={buttonStyle} disabled={busy}>{busy ? 'Saving…' : 'Save password and continue'}</button>
      </form>}
      {error && <p role="alert" style={{color:'#ffa59e'}}>{error}</p>}
    </section>
  </main>;
}
