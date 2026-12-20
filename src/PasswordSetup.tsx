import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

export function PasswordSetup() {
  const [ready,setReady] = useState(false);
  const [hasSession,setHasSession] = useState(false);
  const [password,setPassword] = useState('');
  const [confirmation,setConfirmation] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  useEffect(() => {
    if (!supabase) { setError('The account service is not configured.'); setReady(true); return; }
    void supabase.auth.getSession().then(({data,error}) => { setHasSession(!!data.session); setReady(true); if(error) setError(error.message); });
    const {data} = supabase.auth.onAuthStateChange((_event,session) => { setHasSession(!!session); setReady(true); });
    return () => data.subscription.unsubscribe();
  },[]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if(!supabase || busy) return;
    if(password.length < 12) { setError('Use at least 12 characters.'); return; }
    if(password !== confirmation) { setError('The passwords do not match.'); return; }
    setBusy(true); setError('');
    try {
      const {error} = await supabase.auth.updateUser({password});
      if(error) throw error;
      await supabase.rpc('accept_restaurant_invite');
      window.location.assign(`/admin?restaurant=${encodeURIComponent(new URLSearchParams(window.location.search).get('restaurant') || 'the-cave')}`);
    } catch(error) { setError(error instanceof Error ? error.message : 'Could not save your password.'); }
    finally { setBusy(false); }
  };
  const fieldStyle = { width:'100%',minHeight:46,border:'1px solid #4c6259',borderRadius:8,padding:'10px 12px',background:'#17221e',color:'#f2efe8',boxSizing:'border-box' as const };
  return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#101a16',color:'#f2efe8',padding:24,fontFamily:'system-ui'}}>
    <section style={{width:'100%',maxWidth:420,padding:28,border:'1px solid #344b40',borderRadius:16,background:'#202b26'}}>
      <h1 style={{marginTop:0}}>Set your password</h1>
      {!ready ? <p role="status">Checking your setup link…</p> : !hasSession ? <><p>This setup link has expired or is invalid. Request a new invitation or password reset.</p><a style={{color:'#b8dccb'}} href={`/admin?restaurant=${encodeURIComponent(new URLSearchParams(window.location.search).get("restaurant") || "the-cave")}`}>Return to sign in</a></> :
      <form onSubmit={submit} style={{display:'grid',gap:16}}>
        <p>Choose a password of at least 12 characters for your account.</p>
        <label>New password<input style={fieldStyle} type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)} /></label>
        <label>Confirm password<input style={fieldStyle} type="password" autoComplete="new-password" minLength={12} required value={confirmation} onChange={e=>setConfirmation(e.target.value)} /></label>
        <button style={{minHeight:46,border:0,borderRadius:8,background:'#acd3c1',color:'#11251c',fontWeight:600,cursor:'pointer'}} disabled={busy}>{busy ? 'Saving…' : 'Save password and continue'}</button>
      </form>}
      {error && <p role="alert" style={{color:'#ffa59e'}}>{error}</p>}
    </section>
  </main>;
}

