import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

function createAdminApp() {
  if (getApps().length) return getApp();

  const serviceAccountJson = process.env['FIREBASE_SERVICE_ACCOUNT_KEY']?.trim();
  if (serviceAccountJson) {
    const parsed = JSON.parse(serviceAccountJson);
    return initializeApp({ credential: cert(parsed) });
  }

  const projectId =
    process.env['FIREBASE_PROJECT_ID']?.trim() ||
    process.env['VITE_FIREBASE_PROJECT_ID']?.trim() ||
    firebaseConfig.projectId;

  return initializeApp(projectId ? { projectId } : undefined);
}

const adminApp = createAdminApp();
export const adminAuth = getAuth(adminApp);
