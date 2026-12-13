'use client';

import React, { useState } from 'react';
import {
  fetchScripts,
  publishScript,
  removeScript,
  signInEmailPassword,
  signUpEmailPassword,
  signOutAccount,
  addModeratorEmail,
  type ScriptRecord,
} from '@/app/actions/scripts';

const GLOW_COLORS = [
  'Red',
  'Blue',
  'Purple',
  'Green',
  'Cyan',
  'Gold',
  'Rainbow',
  'White',
] as const;

type Props = {
  initialScripts: ScriptRecord[];
  initialUserEmail: string | null;
  initialUserId: string | null;
  initialRole: 'visitor' | 'moderator' | 'owner';
};

export default function ScriptVaultClient({
  initialScripts,
  initialUserEmail,
  initialUserId,
  initialRole,
}: Props) {
  const [scripts, setScripts] = useState<ScriptRecord[]>(initialScripts);
  const [userEmail, setUserEmail] = useState<string | null>(initialUserEmail);
  const [userId, setUserId] = useState<string | null>(initialUserId);
  const [role, setRole] = useState<'visitor' | 'moderator' | 'owner'>(initialRole);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scriptCode, setScriptCode] = useState('');
  const [glowColor, setGlowColor] = useState<string>('Purple');
  const [glowIntensity, setGlowIntensity] = useState<number>(65);
  const [glowSpeed, setGlowSpeed] = useState<number>(3);
  const [glowAnimated, setGlowAnimated] = useState<boolean>(false);
  const [modEmailInput, setModEmailInput] = useState('');
  const [busy, setBusy] = useState(false);

  const canPublish = role === 'owner' || role === 'moderator';

  async function refreshFromCloud() {
    const latest = await fetchScripts();
    setScripts(latest);
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    const res =
      authMode === 'signin'
        ? await signInEmailPassword(emailInput, passwordInput)
        : await signUpEmailPassword(emailInput, passwordInput);
    setBusy(false);

    if (res.error) {
      setStatusMsg(res.error);
      return;
    }

    setEmailInput('');
    setPasswordInput('');
    setStatusMsg('Authenticated with Supabase. Reloading live state...');
    window.location.reload();
  }

  async function handleSignOut() {
    setBusy(true);
    await signOutAccount();
    setUserEmail(null);
    setUserId(null);
    setRole('visitor');
    setBusy(false);
    setStatusMsg('Signed out.');
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);

    const res = await publishScript({
      title,
      description,
      scriptCode,
      glowColor,
      glowIntensity,
      glowSpeed,
      glowAnimated,
    });

    setBusy(false);
    if (res.error) {
      setStatusMsg(res.error);
      return;
    }

    setTitle('');
    setDescription('');
    setScriptCode('');
    await refreshFromCloud();
    setStatusMsg('Script published to Supabase cloud database.');
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setStatusMsg(null);
    const res = await removeScript(id);
    setBusy(false);

    if (res.error) {
      setStatusMsg(res.error);
      return;
    }

    await refreshFromCloud();
    setStatusMsg('Script deleted from Supabase cloud database.');
  }

  async function handleAddMod(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    const res = await addModeratorEmail(modEmailInput);
    setBusy(false);

    if (res.error) {
      setStatusMsg(res.error);
      return;
    }

    setModEmailInput('');
    setStatusMsg('Moderator email saved in Supabase.');
  }

  function handleCopyCode(item: ScriptRecord) {
    navigator.clipboard.writeText(item.script_code);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6 max-w-5xl mx-auto space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-wide text-cyan-400">STAS-Scripts</h1>
          <p className="text-xs text-zinc-400">
            Role: <span className="uppercase font-semibold text-zinc-200">{role}</span>
            {userEmail ? ` (${userEmail})` : ' (Guest / Read-Only)'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshFromCloud}
            disabled={busy}
            className="px-3 py-1.5 text-xs rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700"
          >
            Sync Cloud
          </button>
          {userEmail && (
            <button
              type="button"
              onClick={handleSignOut}
              disabled={busy}
              className="px-3 py-1.5 text-xs rounded bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200"
            >
              Sign Out
            </button>
          )}
        </div>
      </header>

      {statusMsg && (
        <div className="p-3 rounded bg-zinc-900 border border-cyan-800 text-sm text-cyan-200">
          {statusMsg}
        </div>
      )}

      {!userEmail && (
        <section className="p-5 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className={`px-3 py-1 rounded text-sm ${
                authMode === 'signin' ? 'bg-cyan-600 text-white' : 'bg-zinc-800 text-zinc-300'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className={`px-3 py-1 rounded text-sm ${
                authMode === 'signup' ? 'bg-cyan-600 text-white' : 'bg-zinc-800 text-zinc-300'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="grid sm:grid-cols-3 gap-3">
            <input
              type="email"
              required
              placeholder="Email address"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="px-3 py-2 rounded bg-zinc-950 border border-zinc-700 text-sm"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              className="px-3 py-2 rounded bg-zinc-950 border border-zinc-700 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-sm font-medium"
            >
              {authMode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-200">Script Vault ({scripts.length})</h2>
        {scripts.length === 0 ? (
          <p className="text-sm text-zinc-400">No scripts published in Supabase yet.</p>
        ) : (
          <div className="grid gap-4">
            {scripts.map((item) => {
              const canDelete =
                role === 'owner' || (role === 'moderator' && userId && item.author_id === userId);
              return (
                <article
                  key={item.id}
                  className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-white">{item.title}</h3>
                      {item.description && (
                        <p className="text-xs text-zinc-400 mt-0.5">{item.description}</p>
                      )}
                      <p className="text-[11px] text-zinc-500 mt-1">
                        By {item.author_email} • Glow: {item.glow_color}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(item)}
                        className="px-3 py-1 rounded text-xs bg-zinc-800 hover:bg-zinc-700 border border-zinc-700"
                      >
                        {copiedId === item.id ? 'Copied successfully!' : 'Copy Script'}
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={busy}
                          className="px-3 py-1 rounded text-xs bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                  <pre className="p-3 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 overflow-x-auto whitespace-pre-wrap break-words">
                    {item.script_code}
                  </pre>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {role === 'owner' && (
        <section className="p-5 rounded-xl bg-zinc-900 border border-amber-800/60 space-y-3">
          <h2 className="text-base font-semibold text-amber-300">Owner Controls: Add Moderator</h2>
          <form onSubmit={handleAddMod} className="flex flex-wrap gap-3">
            <input
              type="email"
              required
              placeholder="moderator@example.com"
              value={modEmailInput}
              onChange={(e) => setModEmailInput(e.target.value)}
              className="px-3 py-2 rounded bg-zinc-950 border border-zinc-700 text-sm flex-1 min-w-[220px]"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded bg-amber-600 hover:bg-amber-500 text-sm font-medium text-black"
            >
              Grant Moderator Role
            </button>
          </form>
        </section>
      )}

      {canPublish && (
        <section className="p-5 rounded-xl bg-zinc-900 border border-cyan-900/70 space-y-4">
          <h2 className="text-lg font-semibold text-cyan-300">Publisher Studio</h2>
          <form onSubmit={handlePublish} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Script Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-700 text-sm"
            />
            <input
              type="text"
              placeholder="Short description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-700 text-sm"
            />
            <textarea
              required
              rows={6}
              placeholder="Paste plain-text script code..."
              value={scriptCode}
              onChange={(e) => setScriptCode(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-700 text-xs font-mono"
            />

            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-zinc-400">Glow Color</span>
                <select
                  value={glowColor}
                  onChange={(e) => setGlowColor(e.target.value)}
                  className="w-full px-2 py-2 rounded bg-zinc-950 border border-zinc-700"
                >
                  {GLOW_COLORS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Glow Intensity ({glowIntensity}%)</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={glowIntensity}
                  onChange={(e) => setGlowIntensity(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <label className="space-y-1">
                <span className="text-zinc-400">Glow Speed ({glowSpeed})</span>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={glowSpeed}
                  onChange={(e) => setGlowSpeed(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={glowAnimated}
                onChange={(e) => setGlowAnimated(e.target.checked)}
              />
              Animate Title Glow
            </label>

            <div>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-sm font-semibold text-white"
              >
                Publish New Script
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}
