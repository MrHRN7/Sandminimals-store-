import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { BRAND_PHONE, BRAND_WHATSAPP_URL } from '../lib/format.ts';
import { useStore } from '../store/useStore.ts';
import { LUXE_EASE } from './MotionPrimitives.tsx';

export function WhatsAppFloat() {
  const route = useStore((s) => s.route);
  const isCartOpen = useStore((s) => s.isCartOpen);
  const isSearchOpen = useStore((s) => s.isSearchOpen);
  const isAuthModalOpen = useStore((s) => s.isAuthModalOpen);

  const visible = !(
    route.page === 'checkout' ||
    route.page === 'payment' ||
    isCartOpen ||
    isSearchOpen ||
    isAuthModalOpen
  );

  return (
    <AnimatePresence>
      {visible && (
        <motion.a
          href={BRAND_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`پشتیبانی واتساپ ${BRAND_PHONE}`}
          initial={{ opacity: 0, y: 16, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.28, ease: LUXE_EASE }}
          className="no-print fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-[calc(1rem+env(safe-area-inset-right))] sm:right-5 z-40 group flex items-center justify-center gap-2.5 bg-[#141915] border border-[#2A342C] text-[#F4F0E8] min-w-[44px] min-h-[44px] px-3.5 py-2.5 shadow-[0_10px_28px_-8px_rgba(20,25,21,0.5)] hover:bg-[#2D4739] hover:border-[#2D4739] transition-colors duration-200"
        >
          <MessageCircle className="w-5 h-5 stroke-[1.6] text-[#C7A97F] group-hover:text-[#F4F0E8] shrink-0 transition-all duration-200 group-hover:rotate-[-8deg]" />
          <span className="hidden sm:inline text-xs font-medium whitespace-nowrap">
            پشتیبانی واتساپ
          </span>
        </motion.a>
      )}
    </AnimatePresence>
  );
}
