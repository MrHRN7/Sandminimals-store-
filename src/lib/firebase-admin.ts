import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function resolveProjectId(): string {
  const fromEnv =
    process.env['FIREBASE_PROJECT_ID']?.trim() ||
    process.env['VITE_FIREBASE_PROJECT_ID']?.trim();
  if (fromEnv) return fromEnv;

  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    if (parsed.projectId?.trim()) return parsed.projectId.trim();
  } catch {
    // Fallback below
  }

  return '';
}

function createAdminApp() {
  if (getApps().length) return getApp();

  const serviceAccountJson = process.env['FIREBASE_SERVICE_ACCOUNT_KEY']?.trim();
  if (serviceAccountJson) {
    const parsed = JSON.parse(serviceAccountJson);
    return initializeApp({ credential: cert(parsed) });
  }

  const projectId = resolveProjectId();
  return initializeApp(projectId ? { projectId } : undefined);
}

const adminApp = createAdminApp();
export const adminAuth = getAuth(adminApp);
