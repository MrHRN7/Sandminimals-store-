import type { Auth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let cachedAuthPromise: Promise<Auth> | null = null;

async function getAdminAuth(): Promise<Auth> {
  if (!cachedAuthPromise) {
    cachedAuthPromise = (async () => {
      const [{ initializeApp, getApps, getApp, cert }, { getAuth }] = await Promise.all([
        import('firebase-admin/app'),
        import('firebase-admin/auth'),
      ]);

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

      return getAuth(adminApp);
    })();
  }

  return cachedAuthPromise;
}

export const adminAuth = {
  verifyIdToken: async (...args: Parameters<Auth['verifyIdToken']>) => {
    const auth = await getAdminAuth();
    return auth.verifyIdToken(...args);
  },
};
