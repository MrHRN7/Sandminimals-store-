import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AdminApp } from './admin/AdminApp.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { LUXE_EASE } from './components/MotionPrimitives.tsx';
import { SearchOverlay } from './components/SearchOverlay.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { WhatsAppFloat } from './components/WhatsAppFloat.tsx';
import { auth, authFetch } from './lib/firebase.ts';
import { pathToRoute } from './lib/seo.ts';
import { AccountPage } from './pages/AccountPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { OrderSuccessPage } from './pages/OrderSuccessPage.tsx';
import { PaymentSimulatorPage } from './pages/PaymentSimulatorPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { useStore } from './store/useStore.ts';
import type { UserProfileDTO } from './types/store.ts';

export default function App() {
  const route = useStore((s) => s.route);
  const setUserProfile = useStore((s) => s.setUserProfile);
  const setWishlistIds = useStore((s) => s.setWishlistIds);
  const setAuthLoading = useStore((s) => s.setAuthLoading);

  useEffect(() => {
    const onPopState = () => {
      useStore.setState({ route: pathToRoute(window.location.pathname + window.location.search) });
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        useStore.setState({ route: pathToRoute(window.location.pathname + window.location.search) });
        void useStore.getState().syncCartWithServer();
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUserProfile(null);
        setWishlistIds([]);
        setAuthLoading(false);
        return;
      }
      try {
        const res = await authFetch('/api/me');
        if (res.ok) {
          const data = (await res.json()) as { user: UserProfileDTO; wishlistIds?: number[] };
          setUserProfile(data.user);
          setWishlistIds(data.wishlistIds ?? []);
          void useStore.getState().syncCartWithServer();
        }
      } catch (err) {
        console.error('Failed to sync authenticated user:', err);
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, [setUserProfile, setWishlistIds, setAuthLoading]);

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'shop':
        return <ShopPage />;
      case 'product':
        return <ProductDetailPage slug={route.slug} />;
      case 'checkout':
        return <CheckoutPage />;
      case 'payment':
        return <PaymentSimulatorPage orderNumber={route.orderNumber} />;
      case 'order-success':
        return <OrderSuccessPage orderNumber={route.orderNumber} />;
      case 'account':
        return <AccountPage />;
      case 'contact':
        return <ContactPage />;
      case 'not-found':
      default:
        return <NotFoundPage path={route.page === 'not-found' ? route.path : undefined} />;
    }
  };

  const routeKey =
    route.page === 'product'
      ? `product-${route.slug}`
      : route.page === 'shop'
        ? `shop-${route.category ?? 'all'}`
        : route.page === 'order-success'
          ? `order-${route.orderNumber}`
          : route.page === 'payment'
            ? `payment-${route.orderNumber}`
            : route.page;

  if (route.page === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <ErrorBoundary>
          <AdminApp section={route.section ?? 'overview'} />
          <AuthModal />
          <ToastContainer />
        </ErrorBoundary>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <div className="min-h-[100dvh] flex flex-col bg-[#F6F3ED] text-[#1C211D] overflow-x-clip">
          <Header />
          <main className="flex-1">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={routeKey}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: LUXE_EASE }}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </main>
          <Footer />

          {/* Overlays & Global Feedback */}
          <CartDrawer />
          <SearchOverlay />
          <AuthModal />
          <WhatsAppFloat />
          <ToastContainer />
        </div>
      </ErrorBoundary>
    </MotionConfig>
  );
}
