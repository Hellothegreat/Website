import { fetchScripts, getSessionAndRole } from '@/app/actions/scripts';
import ScriptVaultClient from '@/components/ScriptVaultClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [scripts, authState] = await Promise.all([fetchScripts(), getSessionAndRole()]);

  return (
    <ScriptVaultClient
      initialScripts={scripts}
      initialUserEmail={authState.email}
      initialUserId={authState.userId}
      initialRole={authState.role}
    />
  );
}
