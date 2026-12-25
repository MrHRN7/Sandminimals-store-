import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, authFetch } from '../lib/firebase.ts';
import { usePageSeo } from '../lib/seo.ts';
import { useStore } from '../store/useStore.ts';
import type { AdminSection } from '../types/store.ts';
import { AdminLayout } from './AdminLayout.tsx';
import type { AdminContextDTO } from './adminTypes.ts';
import { AdminCmsPage } from './pages/AdminCmsPage.tsx';
import { AdminCustomersPage } from './pages/AdminCustomersPage.tsx';
import { AdminOrdersPage } from './pages/AdminOrdersPage.tsx';
import { AdminOverviewPage } from './pages/AdminOverviewPage.tsx';
import { AdminProductsPage } from './pages/AdminProductsPage.tsx';
import { AdminPromotionsPage } from './pages/AdminPromotionsPage.tsx';
import { AdminReportsPage } from './pages/AdminReportsPage.tsx';

interface AdminAppProps {
  section: AdminSection;
}

export function AdminApp({ section }: AdminAppProps) {
  usePageSeo({
    title: 'پنل مدیریت | SAND MINIMALS',
    description: 'پنل مدیریت فروشگاه پوشاک مردانه سند مینیمالز.',
    canonicalPath: '/admin',
    noIndex: true,
  });

  const navigate = useStore((s) => s.navigate);
  const showToast = useStore((s) => s.showToast);

  const [authState, setAuthState] = useState<'loading' | 'unauth' | 'forbidden' | 'ready'>('loading');
  const [admin, setAdmin] = useState<AdminContextDTO | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const verifyAdminSession = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) {
      setAdmin(null);
      setAuthState('unauth');
      return;
    }
    setAuthState('loading');
    setErrorMessage(undefined);
    try {
      const res = await authFetch('/api/admin/me');
      if (res.status === 401) {
        setAdmin(null);
        setAuthState('unauth');
        return;
      }
      if (res.status === 403) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setAdmin(null);
        setErrorMessage(j.error);
        setAuthState('forbidden');
        return;
      }
      if (!res.ok) {
        throw new Error('خطا در ارتباط با سرور پنل مدیریت.');
      }
      const data = (await res.json()) as { admin: AdminContextDTO };
      setAdmin(data.admin);
      setAuthState('ready');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'خطا در احراز هویت پنل مدیریت');
      setAuthState('forbidden');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setAdmin(null);
        setAuthState('unauth');
      } else {
        void verifyAdminSession();
      }
    });
    return () => unsub();
  }, [verifyAdminSession]);

  const handleSelectSection = useCallback(
    (next: AdminSection) => {
      navigate({ page: 'admin', section: next });
    },
    [navigate],
  );

  const renderSection = () => {
    if (!admin) return null;
    const perms = admin.permissions;

    const noAccess = (
      <div className="bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#222A24] p-12 text-center space-y-3">
        <p className="text-sm font-semibold">دسترسی به این بخش برای نقش شما فعال نیست.</p>
        <p className="text-xs text-[#69675E]">در صورت نیاز با مالک فروشگاه تماس بگیرید.</p>
      </div>
    );

    switch (section) {
      case 'overview':
        return perms.includes('overview:read') ? (
          <AdminOverviewPage
            permissions={perms}
            onNavigateSection={handleSelectSection}
            showToast={showToast}
          />
        ) : (
          noAccess
        );
      case 'products':
        return perms.includes('products:read') ? (
          <AdminProductsPage permissions={perms} showToast={showToast} />
        ) : (
          noAccess
        );
      case 'orders':
        return perms.includes('orders:read') ? (
          <AdminOrdersPage permissions={perms} initialTab="orders" showToast={showToast} />
        ) : (
          noAccess
        );
      case 'rma':
        return perms.includes('rma:read') ? (
          <AdminOrdersPage permissions={perms} initialTab="rma" showToast={showToast} />
        ) : (
          noAccess
        );
      case 'customers':
        return perms.includes('customers:read') ? (
          <AdminCustomersPage
            permissions={perms}
            currentUserId={admin.id}
            showToast={showToast}
          />
        ) : (
          noAccess
        );
      case 'promotions':
        return perms.includes('promotions:read') ? (
          <AdminPromotionsPage permissions={perms} showToast={showToast} />
        ) : (
          noAccess
        );
      case 'cms':
        return perms.includes('cms:read') ? (
          <AdminCmsPage permissions={perms} showToast={showToast} />
        ) : (
          noAccess
        );
      case 'reports':
        return perms.includes('reports:read') ? (
          <AdminReportsPage permissions={perms} initialTab="reports" showToast={showToast} />
        ) : (
          noAccess
        );
      case 'audit':
        return perms.includes('audit:read') ? (
          <AdminReportsPage permissions={perms} initialTab="audit" showToast={showToast} />
        ) : (
          noAccess
        );
      default:
        return (
          <AdminOverviewPage
            permissions={perms}
            onNavigateSection={handleSelectSection}
            showToast={showToast}
          />
        );
    }
  };

  return (
    <AdminLayout
      section={section}
      admin={admin}
      authState={authState}
      errorMessage={errorMessage}
      onRetryAuth={() => void verifyAdminSession()}
      onSelectSection={handleSelectSection}
    >
      {renderSection()}
    </AdminLayout>
  );
}
