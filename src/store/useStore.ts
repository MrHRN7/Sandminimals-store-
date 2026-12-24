import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { pathToRoute, routeToPath } from '../lib/seo.ts';
import type { AppRoute, CartItem, UserProfileDTO } from '../types/store.ts';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreState {
  route: AppRoute;
  cart: CartItem[];
  wishlistIds: number[];
  recentSlugs: string[];
  recentSearches: string[];
  isCartOpen: boolean;
  isSearchOpen: boolean;
  isAuthModalOpen: boolean;
  userProfile: UserProfileDTO | null;
  authLoading: boolean;
  toasts: ToastMessage[];

  navigate: (route: AppRoute) => void;
  addToCart: (item: CartItem) => void;
  updateCartQty: (variantId: number, delta: number) => void;
  removeFromCart: (variantId: number) => void;
  clearCart: () => void;
  syncCartWithServer: () => Promise<void>;
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setAuthModalOpen: (open: boolean) => void;
  setUserProfile: (profile: UserProfileDTO | null) => void;
  setAuthLoading: (loading: boolean) => void;
  setWishlistIds: (ids: number[]) => void;
  toggleWishlistLocal: (productId: number) => void;
  addRecentSlug: (slug: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      route:
        typeof window !== 'undefined'
          ? pathToRoute(window.location.pathname + window.location.search)
          : { page: 'home' },
      cart: [],
      wishlistIds: [],
      recentSlugs: [],
      recentSearches: [],
      isCartOpen: false,
      isSearchOpen: false,
      isAuthModalOpen: false,
      userProfile: null,
      authLoading: true,
      toasts: [],

      navigate: (route) => {
        set({ route, isSearchOpen: false, isCartOpen: false });
        if (typeof window !== 'undefined') {
          const nextPath = routeToPath(route);
          const currentFull = window.location.pathname + window.location.search;
          if (currentFull !== nextPath) {
            window.history.pushState(null, '', nextPath);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      },

      addToCart: (newItem) => {
        const cart = get().cart;
        const existing = cart.find((item) => item.variantId === newItem.variantId);
        if (existing) {
          const nextQty = Math.min(existing.quantity + newItem.quantity, newItem.maxStock);
          if (nextQty === existing.quantity) {
            get().showToast('حداکثر موجودی انبار این سایز و رنگ در سبد خرید شما قرار دارد.', 'info');
            set({ isCartOpen: true });
            return;
          }
          set({
            cart: cart.map((item) =>
              item.variantId === newItem.variantId ? { ...item, quantity: nextQty } : item,
            ),
            isCartOpen: true,
          });
        } else {
          set({
            cart: [...cart, { ...newItem, quantity: Math.min(newItem.quantity, newItem.maxStock) }],
            isCartOpen: true,
          });
        }
        get().showToast(`«${newItem.titleFa}» به سبد خرید اضافه شد.`, 'success');
      },

      updateCartQty: (variantId, delta) => {
        const cart = get().cart;
        const target = cart.find((i) => i.variantId === variantId);
        if (!target) return;
        const nextQty = target.quantity + delta;
        if (nextQty <= 0) {
          set({ cart: cart.filter((i) => i.variantId !== variantId) });
          return;
        }
        if (nextQty > target.maxStock) {
          get().showToast('تعداد درخواستی بیش از موجودی فعلی انبار است.', 'info');
          return;
        }
        set({
          cart: cart.map((i) => (i.variantId === variantId ? { ...i, quantity: nextQty } : i)),
        });
      },

      removeFromCart: (variantId) => {
        set({ cart: get().cart.filter((i) => i.variantId !== variantId) });
        get().showToast('محصول از سبد خرید حذف شد.', 'info');
      },

      clearCart: () => set({ cart: [] }),

      syncCartWithServer: async () => {
        const current = get().cart;
        if (current.length === 0) return;
        try {
          const res = await fetch('/api/cart/revalidate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ variantIds: current.map((i) => i.variantId) }),
          });
          if (!res.ok) return;
          const data = (await res.json()) as {
            items?: {
              variantId: number;
              productId: number;
              slug: string;
              titleFa: string;
              titleEn: string;
              colorName: string;
              colorHex: string;
              size: string;
              unitPrice: number;
              maxStock: number;
              imageUrl: string;
            }[];
          };
          if (!data.items) return;
          const liveMap = new Map(data.items.map((item) => [item.variantId, item]));
          const nextCart: CartItem[] = [];
          let adjusted = false;
          let removed = false;
          let priceChanged = false;
          for (const item of current) {
            const live = liveMap.get(item.variantId);
            if (!live || live.maxStock <= 0) {
              removed = true;
              continue;
            }
            if (live.unitPrice !== item.unitPrice) {
              priceChanged = true;
            }
            const nextQty = Math.min(item.quantity, live.maxStock);
            if (nextQty !== item.quantity) {
              adjusted = true;
            }
            nextCart.push({
              ...live,
              quantity: nextQty,
            });
          }
          set({ cart: nextCart });
          if (removed) {
            get().showToast('برخی اقلام ناموجود از سبد خرید شما حذف شدند.', 'info');
          } else if (adjusted || priceChanged) {
            get().showToast('قیمت یا موجودی سبد خرید بر اساس اطلاعات جدید انبار به‌روز شد.', 'info');
          }
        } catch {
          // Keep local cart intact when temporarily offline
        }
      },

      setCartOpen: (open) => set({ isCartOpen: open }),
      setSearchOpen: (open) => set({ isSearchOpen: open }),
      setAuthModalOpen: (open) => set({ isAuthModalOpen: open }),
      setUserProfile: (profile) => set({ userProfile: profile }),
      setAuthLoading: (loading) => set({ authLoading: loading }),
      setWishlistIds: (ids) => set({ wishlistIds: ids }),
      toggleWishlistLocal: (productId) => {
        const current = get().wishlistIds;
        if (current.includes(productId)) {
          set({ wishlistIds: current.filter((id) => id !== productId) });
        } else {
          set({ wishlistIds: [...current, productId] });
        }
      },

      addRecentSlug: (slug) => {
        const clean = slug.trim();
        if (!clean) return;
        const next = [clean, ...get().recentSlugs.filter((s) => s !== clean)].slice(0, 6);
        set({ recentSlugs: next });
      },

      addRecentSearch: (query) => {
        const clean = query.trim();
        if (clean.length < 2) return;
        const next = [clean, ...get().recentSearches.filter((q) => q !== clean)].slice(0, 5);
        set({ recentSearches: next });
      },

      clearRecentSearches: () => set({ recentSearches: [] }),

      showToast: (message, type = 'info') => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set({ toasts: [...get().toasts, { id, message, type }] });
        setTimeout(() => {
          get().removeToast(id);
        }, 3600);
      },

      removeToast: (id) => {
        set({ toasts: get().toasts.filter((t) => t.id !== id) });
      },
    }),
    {
      name: 'sand-minimals-store',
      partialize: (state) => ({
        cart: state.cart,
        recentSlugs: state.recentSlugs,
        recentSearches: state.recentSearches,
      }),
    },
  ),
);
