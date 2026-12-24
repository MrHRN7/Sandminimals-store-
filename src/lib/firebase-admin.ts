import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let cachedAuth: Auth | null = null;

export function getAdminAuth(): Auth {
  if (cachedAuth) return cachedAuth;

  const adminApp = getApps().length
    ? getApp()
    : (() => {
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
      })();

  cachedAuth = getAuth(adminApp);
  return cachedAuth;
}

export const adminAuth = {
  verifyIdToken: (...args: Parameters<Auth['verifyIdToken']>) =>
    getAdminAuth().verifyIdToken(...args),
};
