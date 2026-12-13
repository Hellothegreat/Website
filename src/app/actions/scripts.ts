'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

const OWNER_EMAIL = 'hellogaming90186@gmail.com';
const ALLOWED_COLORS = new Set([
  'Red',
  'Blue',
  'Purple',
  'Green',
  'Cyan',
  'Gold',
  'Rainbow',
  'White',
]);

export type ScriptRecord = {
  id: string;
  title: string;
  description: string | null;
  script_code: string;
  glow_color: string;
  glow_intensity: number;
  glow_speed: number;
  glow_animated: boolean;
  author_id: string;
  author_email: string;
  author_role: string;
  created_at: string;
};

export type NewScriptPayload = {
  title: string;
  description?: string;
  scriptCode: string;
  glowColor: string;
  glowIntensity: number;
  glowSpeed: number;
  glowAnimated: boolean;
};

async function resolveRole(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return { user: null, role: 'visitor' as const };
  }

  const email = user.email.toLowerCase();
  if (email === OWNER_EMAIL) {
    return { user, role: 'owner' as const };
  }

  const { data: mod } = await supabase
    .from('moderators')
    .select('id')
    .ilike('email', email)
    .maybeSingle();

  if (mod) {
    return { user, role: 'moderator' as const };
  }

  return { user, role: 'visitor' as const };
}

export async function getSessionAndRole() {
  const supabase = await createClient();
  const { user, role } = await resolveRole(supabase);
  return {
    email: user?.email ?? null,
    userId: user?.id ?? null,
    role,
  };
}

export async function signInEmailPassword(email: string, password: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/');
  return { email: data.user.email ?? null };
}

export async function signUpEmailPassword(email: string, password: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/');
  return { email: data.user?.email ?? null };
}

export async function signOutAccount() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/');
}

export async function fetchScripts(): Promise<ScriptRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('scripts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return [];
  }

  return (data ?? []) as ScriptRecord[];
}

export async function publishScript(payload: NewScriptPayload) {
  const supabase = await createClient();
  const { user, role } = await resolveRole(supabase);

  if (!user || (role !== 'owner' && role !== 'moderator')) {
    return { error: 'Only Owner or an approved Moderator can publish scripts.' };
  }

  const title = payload.title.trim();
  const scriptCode = payload.scriptCode.trim();
  if (!title || !scriptCode) {
    return { error: 'Script title and code are required.' };
  }

  const glowColor = ALLOWED_COLORS.has(payload.glowColor) ? payload.glowColor : 'Purple';
  const glowIntensity = Math.min(100, Math.max(10, Number(payload.glowIntensity) || 65));
  const glowSpeed = Math.min(10, Math.max(1, Number(payload.glowSpeed) || 3));

  const { data, error } = await supabase
    .from('scripts')
    .insert({
      title,
      description: payload.description?.trim() || null,
      script_code: scriptCode,
      glow_color: glowColor,
      glow_intensity: glowIntensity,
      glow_speed: glowSpeed,
      glow_animated: Boolean(payload.glowAnimated),
      author_id: user.id,
      author_email: user.email!.toLowerCase(),
      author_role: role,
    })
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/');
  return { script: data as ScriptRecord };
}

export async function removeScript(scriptId: string) {
  const supabase = await createClient();
  const { user, role } = await resolveRole(supabase);

  if (!user) {
    return { error: 'Sign in required.' };
  }

  const { data: existing } = await supabase
    .from('scripts')
    .select('id, author_id')
    .eq('id', scriptId)
    .maybeSingle();

  if (!existing) {
    return { error: 'Script not found.' };
  }

  if (role !== 'owner' && existing.author_id !== user.id) {
    return { error: 'Moderators can only delete their own scripts.' };
  }

  const { error } = await supabase.from('scripts').delete().eq('id', scriptId);
  if (error) {
    return { error: error.message };
  }

  revalidatePath('/');
  return { success: true };
}

export async function addModeratorEmail(email: string) {
  const supabase = await createClient();
  const { user, role } = await resolveRole(supabase);

  if (!user || role !== 'owner') {
    return { error: 'Only Owner can add moderators.' };
  }

  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    return { error: 'Enter a valid email.' };
  }

  const { error } = await supabase
    .from('moderators')
    .upsert({ email: normalized, added_by: user.id }, { onConflict: 'email' });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/');
  return { success: true };
}
