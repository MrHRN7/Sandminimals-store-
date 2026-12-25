import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  RefreshCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { authFetch, logOut } from '../lib/firebase.ts';
import { formatPrice } from '../lib/format.ts';
import { useStore } from '../store/useStore.ts';
import type { AdminSection } from '../types/store.ts';
import {
  ROLE_LABELS_FA,
  type AdminContextDTO,
  type AdminPermission,
} from './adminTypes.ts';

interface NavItem {
  id: AdminSection;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
  permission: AdminPermission;
  mobileNav?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'داشبورد و آمار', shortLabel: 'داشبورد', icon: LayoutDashboard, permission: 'overview:read', mobileNav: true },
  { id: 'orders', label: 'سفارش‌ها و ارسال', shortLabel: 'سفارش‌ها', icon: ShoppingBag, permission: 'orders:read', mobileNav: true },
  { id: 'products', label: 'محصولات و موجودی', shortLabel: 'محصولات', icon: Package, permission: 'products:read', mobileNav: true },
  { id: 'rma', label: 'تعویض سایز و مرجوعی', shortLabel: 'مرجوعی', icon: RefreshCcw, permission: 'rma:read' },
  { id: 'customers', label: 'مشتریان و CRM', shortLabel: 'مشتریان', icon: Users, permission: 'customers:read', mobileNav: true },
  { id: 'promotions', label: 'تخفیف‌ها و بنرها', shortLabel: 'تخفیف‌ها', icon: Tag, permission: 'promotions:read' },
  { id: 'cms', label: 'محتوا، نظرات و تنظیمات', shortLabel: 'محتوا', icon: FileText, permission: 'cms:read' },
  { id: 'reports', label: 'گزارش‌های مالی', shortLabel: 'گزارش‌ها', icon: BarChart3, permission: 'reports:read' },
  { id: 'audit', label: 'گزارش فعالیت‌ها (Audit)', shortLabel: 'Audit', icon: ShieldCheck, permission: 'audit:read' },
];

interface CommandSearchResult {
  products: { id: number; titleFa: string; slug: string; price: number }[];
  orders: { id: number; orderNumber: string; customerName: string; status: string; totalAmount: number }[];
  customers: { id: number; fullName: string | null; email: string; phone: string | null; role: string }[];
}

interface AdminLayoutProps {
  section: AdminSection;
  admin: AdminContextDTO | null;
  authState: 'loading' | 'unauth' | 'forbidden' | 'ready';
  errorMessage?: string;
  onRetryAuth: () => void;
  onSelectSection: (s: AdminSection) => void;
  children: ReactNode;
}

export function AdminLayout({
  section,
  admin,
  authState,
  errorMessage,
  onRetryAuth,
  onSelectSection,
  children,
}: AdminLayoutProps) {
  const navigate = useStore((s) => s.navigate);
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen);
  const setUserProfile = useStore((s) => s.setUserProfile);
  const setWishlistIds = useStore((s) => s.setWishlistIds);
  const showToast = useStore((s) => s.showToast);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sand-admin-theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Command palette
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdLoading, setCmdLoading] = useState(false);
  const [cmdResults, setCmdResults] = useState<CommandSearchResult>({
    products: [],
    orders: [],
    customers: [],
  });
  const cmdInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('sand-admin-theme', dark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (authState === 'ready') {
          setCmdOpen((prev) => !prev);
        }
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authState]);

  useEffect(() => {
    if (cmdOpen) {
      window.setTimeout(() => cmdInputRef.current?.focus(), 40);
    } else {
      setCmdQuery('');
      setCmdResults({ products: [], orders: [], customers: [] });
    }
  }, [cmdOpen]);

  useEffect(() => {
    if (!cmdOpen || !cmdQuery.trim()) {
      setCmdResults({ products: [], orders: [], customers: [] });
      setCmdLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setCmdLoading(true);
      try {
        const res = await authFetch(
          `/api/admin/search?q=${encodeURIComponent(cmdQuery.trim())}`,
          { signal: controller.signal },
        );
        if (res.ok) {
          const data = (await res.json()) as CommandSearchResult;
          setCmdResults(data);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        // silent fail for palette
      } finally {
        if (!controller.signal.aborted) setCmdLoading(false);
      }
    }, 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cmdOpen, cmdQuery]);

  const visibleNav = useMemo(() => {
    if (!admin) return [];
    return NAV_ITEMS.filter((item) => admin.permissions.includes(item.permission));
  }, [admin]);

  const mobileNavItems = useMemo(
    () => visibleNav.filter((i) => i.mobileNav).slice(0, 4),
    [visibleNav],
  );

  const handleLogout = useCallback(async () => {
    await logOut();
    setUserProfile(null);
    setWishlistIds([]);
    showToast('از پنل مدیریت خارج شدید.', 'info');
    navigate({ page: 'home' });
  }, [navigate, setUserProfile, setWishlistIds, showToast]);

  const activeNav = visibleNav.find((i) => i.id === section) ?? visibleNav[0];

  const wrapperClass = dark ? 'dark' : '';

  if (authState === 'loading') {
    return (
      <div className={wrapperClass}>
        <div className="min-h-[100dvh] bg-[#ECE6DB] dark:bg-[#101411] text-[#1C211D] dark:text-[#ECE6DB] flex flex-col items-center justify-center gap-4 p-6">
          <div className="font-display text-3xl font-medium tracking-[0.22em]">SAND</div>
          <div className="text-xs text-[#69675E] dark:text-[#8E8A7E]">
            در حال بررسی سطح دسترسی پنل مدیریت...
          </div>
          <div className="w-40 h-0.5 bg-[#D7CEC0] dark:bg-[#242D26] overflow-hidden">
            <div className="w-1/2 h-full bg-[#1C211D] dark:bg-[#ECE6DB] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (authState === 'unauth') {
    return (
      <div className={wrapperClass}>
        <div className="min-h-[100dvh] bg-[#ECE6DB] dark:bg-[#101411] text-[#1C211D] dark:text-[#ECE6DB] flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#2B352D] p-8 sm:p-10 text-center space-y-6">
            <div className="space-y-1.5">
              <div className="font-display text-3xl font-medium tracking-[0.2em]">SAND</div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-[#765836]">
                Management Console
              </div>
            </div>
            <div className="space-y-2">
              <h1 className="text-lg font-semibold">ورود به پنل مدیریت</h1>
              <p className="text-xs text-[#4E5249] dark:text-[#9E998E] leading-6">
                دسترسی به این بخش صرفاً برای مدیران و همکاران مجاز فروشگاه سند مینیمالز امکان‌پذیر است.
              </p>
            </div>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="w-full h-11 bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] text-sm font-medium hover:opacity-90 transition-opacity"
              >
                ورود با حساب گوگل
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'home' })}
                className="w-full h-10 border border-[#C5B9A7] dark:border-[#2F3A31] text-xs text-[#454A42] dark:text-[#B9AC98] hover:border-[#1C211D]"
              >
                بازگشت به فروشگاه
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (authState === 'forbidden' || !admin) {
    return (
      <div className={wrapperClass}>
        <div className="min-h-[100dvh] bg-[#ECE6DB] dark:bg-[#101411] text-[#1C211D] dark:text-[#ECE6DB] flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#2B352D] p-8 sm:p-10 text-center space-y-5">
            <ShieldAlert className="w-10 h-10 mx-auto text-[#7F2D28] stroke-[1.4]" />
            <div className="space-y-2">
              <h1 className="text-lg font-semibold">عدم دسترسی به پنل مدیریت</h1>
              <p className="text-xs text-[#4E5249] dark:text-[#9E998E] leading-6">
                {errorMessage ||
                  'حساب کاربری فعلی شما مجوز ورود به پنل ادمین را ندارد. در صورت نیاز با مالک فروشگاه تماس بگیرید.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={onRetryAuth}
                className="flex-1 h-10 border border-[#1C211D] dark:border-[#ECE6DB] text-xs font-medium"
              >
                بررسی مجدد
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 h-10 bg-[#7F2D28] text-white text-xs font-medium"
              >
                خروج از حساب
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="text-xs text-[#765836] hover:text-[#1C211D] dark:hover:text-white"
            >
              بازگشت به صفحه اصلی فروشگاه
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={wrapperClass}>
      <div className="min-h-[100dvh] bg-[#ECE6DB] dark:bg-[#101411] text-[#1C211D] dark:text-[#ECE6DB] flex overflow-x-clip">
        {/* Desktop Sidebar */}
        <aside
          className={`no-print hidden lg:flex flex-col shrink-0 bg-white dark:bg-[#151A16] border-l border-[#D7CEC0] dark:border-[#222A24] transition-all duration-200 sticky top-0 h-[100dvh] ${
            collapsed ? 'w-[76px]' : 'w-[256px]'
          }`}
        >
          <div className="h-16 px-4 border-b border-[#E3DBCC] dark:border-[#222A24] flex items-center justify-between gap-2">
            {!collapsed && (
              <button
                type="button"
                onClick={() => onSelectSection('overview')}
                className="flex flex-col items-start leading-none"
              >
                <span className="font-display text-xl font-medium tracking-[0.2em]">SAND</span>
                <span className="text-[10px] text-[#765836] mt-0.5">مدیریت فروشگاه</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'باز کردن منو' : 'جمع کردن منو'}
              className="p-2 text-[#4E5249] dark:text-[#9E998E] hover:bg-[#ECE6DB] dark:hover:bg-[#1B221D] mx-auto"
            >
              {collapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  onClick={() => onSelectSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs transition-colors ${
                    collapsed ? 'justify-center' : 'justify-start text-right'
                  } ${
                    active
                      ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] font-medium'
                      : 'text-[#454A42] dark:text-[#B9AC98] hover:bg-[#ECE6DB] dark:hover:bg-[#1B221D]'
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[1.6] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-[#E3DBCC] dark:border-[#222A24] space-y-2">
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#4E5249] dark:text-[#9E998E] hover:bg-[#ECE6DB] dark:hover:bg-[#1B221D] ${
                collapsed ? 'justify-center' : ''
              }`}
              title="مشاهده فروشگاه"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              {!collapsed && <span>مشاهده فروشگاه</span>}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#7F2D28] dark:text-[#E08B7C] hover:bg-[#FBF3F2] dark:hover:bg-[#2B1F1E] ${
                collapsed ? 'justify-center' : ''
              }`}
              title="خروج"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed && <span>خروج از پنل</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-[80] lg:hidden">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="absolute inset-y-0 right-0 w-72 max-w-[85vw] bg-white dark:bg-[#151A16] border-l border-[#D7CEC0] dark:border-[#222A24] flex flex-col">
              <div className="h-16 px-5 border-b border-[#E3DBCC] dark:border-[#222A24] flex items-center justify-between">
                <div className="font-display text-xl font-medium tracking-[0.2em]">SAND</div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="بستن منو"
                  className="p-2 text-[#4E5249] dark:text-[#9E998E]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 text-sm ${
                        active
                          ? 'bg-[#1C211D] dark:bg-[#ECE6DB] text-white dark:text-[#1C211D] font-medium'
                          : 'text-[#454A42] dark:text-[#B9AC98] hover:bg-[#ECE6DB] dark:hover:bg-[#1B221D]'
                      }`}
                    >
                      <Icon className="w-4 h-4 stroke-[1.6] shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-[#E3DBCC] dark:border-[#222A24] space-y-2">
                <div className="text-[11px] text-[#69675E] dark:text-[#8E8A7E] truncate" dir="ltr">
                  {admin.email}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'home' })}
                    className="flex-1 h-9 border border-[#C5B9A7] dark:border-[#2F3A31] text-xs"
                  >
                    فروشگاه
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex-1 h-9 bg-[#7F2D28] text-white text-xs"
                  >
                    خروج
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top bar */}
          <header className="no-print sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#151A16]/95 backdrop-blur-sm border-b border-[#D7CEC0] dark:border-[#222A24] px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="منوی مدیریت"
                className="lg:hidden p-2 -mr-2 text-[#1C211D] dark:text-[#ECE6DB]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-semibold truncate">
                  {activeNav?.label ?? 'پنل مدیریت'}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="inline-flex items-center gap-2 h-9 px-3 bg-[#ECE6DB] dark:bg-[#1B221D] border border-[#D7CEC0] dark:border-[#2B352D] text-xs text-[#4E5249] dark:text-[#9E998E] hover:border-[#8B6A44]"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">جستجوی سریع...</span>
                <kbd className="hidden md:inline text-[10px] px-1.5 py-0.5 bg-white dark:bg-[#151A16] border border-[#C5B9A7] dark:border-[#2F3A31] tabular-nums" dir="ltr">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                aria-label={dark ? 'حالت روشن' : 'حالت تاریک'}
                className="h-9 w-9 flex items-center justify-center border border-[#D7CEC0] dark:border-[#2B352D] text-[#454A42] dark:text-[#C5B9A7] hover:border-[#1C211D] dark:hover:border-white"
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="hidden md:flex flex-col items-end leading-tight pl-1">
                <span className="text-[11px] font-medium text-[#1C211D] dark:text-[#ECE6DB]">
                  {ROLE_LABELS_FA[admin.role] ?? admin.role}
                </span>
                <span className="text-[10px] text-[#69675E] dark:text-[#8E8A7E] max-w-[160px] truncate" dir="ltr">
                  {admin.email}
                </span>
              </div>
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
            {children}
          </main>

          {/* Mobile bottom nav */}
          <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-[#151A16] border-t border-[#D7CEC0] dark:border-[#222A24] pb-[env(safe-area-inset-bottom)]">
            <div className="grid grid-cols-5 h-16">
              {mobileNavItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    className={`flex flex-col items-center justify-center gap-1 text-[10px] ${
                      active
                        ? 'text-[#1C211D] dark:text-[#ECE6DB] font-semibold'
                        : 'text-[#69675E] dark:text-[#8E8A7E]'
                    }`}
                  >
                    <Icon className="w-4 h-4 stroke-[1.6]" />
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex flex-col items-center justify-center gap-1 text-[10px] text-[#69675E] dark:text-[#8E8A7E]"
              >
                <Menu className="w-4 h-4 stroke-[1.6]" />
                <span>بیشتر</span>
              </button>
            </div>
          </nav>
        </div>

        {/* Command Palette Modal */}
        {cmdOpen && (
          <div className="no-print fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] p-4">
            <div
              className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
              onClick={() => setCmdOpen(false)}
            />
            <div className="relative w-full max-w-xl bg-white dark:bg-[#141915] border border-[#D7CEC0] dark:border-[#2B352D] shadow-2xl overflow-hidden z-10">
              <div className="flex items-center gap-3 px-4 h-12 border-b border-[#E3DBCC] dark:border-[#222A24]">
                <Search className="w-4 h-4 text-[#765836] shrink-0" />
                <input
                  ref={cmdInputRef}
                  type="text"
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="جستجوی شماره سفارش، نام محصول، مشتری یا پرش به بخش..."
                  className="flex-1 bg-transparent text-sm focus:outline-none text-[#1C211D] dark:text-[#ECE6DB]"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="text-xs text-[#69675E] px-2 py-1"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-[60dvh] overflow-y-auto p-2 space-y-3">
                {!cmdQuery.trim() && (
                  <div className="p-1">
                    <div className="px-2 py-1 text-[11px] text-[#765836]">دسترسی سریع به بخش‌ها</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-1">
                      {visibleNav.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              onSelectSection(item.id);
                              setCmdOpen(false);
                            }}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs text-right hover:bg-[#ECE6DB] dark:hover:bg-[#1B221D]"
                          >
                            <Icon className="w-3.5 h-3.5 text-[#765836]" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {cmdLoading && (
                  <div className="py-6 text-center text-xs text-[#69675E]">در حال جستجو...</div>
                )}

                {!cmdLoading && cmdQuery.trim() && (
                  <>
                    {cmdResults.orders.length > 0 && (
                      <div>
                        <div className="px-2.5 py-1 text-[11px] text-[#765836]">سفارش‌ها</div>
                        {cmdResults.orders.map((o) => (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => {
                              onSelectSection('orders');
                              setCmdOpen(false);
                            }}
                            className="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-[#ECE6DB] dark:hover:bg-[#1B221D]"
                          >
                            <span className="font-medium" dir="ltr">
                              {o.orderNumber}
                            </span>
                            <span className="text-[#4E5249] dark:text-[#9E998E]">
                              {o.customerName}
                            </span>
                            <span className="tabular-nums">{formatPrice(o.totalAmount)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {cmdResults.products.length > 0 && (
                      <div>
                        <div className="px-2.5 py-1 text-[11px] text-[#765836]">محصولات</div>
                        {cmdResults.products.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              onSelectSection('products');
                              setCmdOpen(false);
                            }}
                            className="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-[#ECE6DB] dark:hover:bg-[#1B221D]"
                          >
                            <span className="font-medium">{p.titleFa}</span>
                            <span className="tabular-nums text-[#4E5249] dark:text-[#9E998E]">
                              {formatPrice(p.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {cmdResults.customers.length > 0 && (
                      <div>
                        <div className="px-2.5 py-1 text-[11px] text-[#765836]">مشتریان</div>
                        {cmdResults.customers.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              onSelectSection('customers');
                              setCmdOpen(false);
                            }}
                            className="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-[#ECE6DB] dark:hover:bg-[#1B221D]"
                          >
                            <span className="font-medium">{c.fullName || c.email}</span>
                            <span className="text-[#69675E] tabular-nums" dir="ltr">
                              {c.phone || c.email}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {cmdResults.orders.length === 0 &&
                      cmdResults.products.length === 0 &&
                      cmdResults.customers.length === 0 && (
                        <div className="py-8 text-center text-xs text-[#69675E]">
                          نتیجه‌ای یافت نشد.
                        </div>
                      )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
