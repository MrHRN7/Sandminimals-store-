import { Instagram, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import {
  normalizeInstagramUrl,
  normalizeWhatsappUrl,
  usePublicSettings,
} from '../lib/publicSettings.ts';
import { useStore } from '../store/useStore.ts';

export function Footer() {
  const navigate = useStore((s) => s.navigate);
  const { contact } = usePublicSettings();
  const whatsappUrl = normalizeWhatsappUrl(contact.whatsapp);
  const instagramUrl = normalizeInstagramUrl(contact.instagram);

  return (
    <footer className="no-print bg-[#F7F5F2] border-t border-[#E4DFD7] text-[#1A1A1A] mt-20">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-14 lg:py-16 pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand summary */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="font-display text-2xl font-medium tracking-[0.22em] text-[#1A1A1A]"
            >
              SAND
            </button>
            <p className="text-sm leading-7 text-[#5A5550] max-w-xs">
              سند مینیمالز؛ پوشاک مردانه مدرن، ساده و باکیفیت در پالت رنگی شنی و خنثی. ارسال فوری به سراسر کشور و امکان خرید حضوری در تهران.
            </p>
            <div className="flex items-center gap-4 pt-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-[#1A1A1A] hover:text-[#8C7A6B] transition-colors"
              >
                <MessageCircle className="w-4 h-4 stroke-[1.5]" />
                <span>واتساپ</span>
              </a>
              <span className="text-[#C7BEB2]" aria-hidden="true">·</span>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-[#1A1A1A] hover:text-[#8C7A6B] transition-colors"
              >
                <Instagram className="w-4 h-4 stroke-[1.5]" />
                <span>اینستاگرام</span>
              </a>
            </div>
          </div>

          {/* Quick links */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-[#1A1A1A]">دسته‌بندی محصولات</h3>
            <ul className="space-y-2.5 text-sm text-[#5A5550]">
              {[
                { label: 'پیراهن مردانه', cat: 'shirt' },
                { label: 'شلوار پارچه‌ای', cat: 'trousers' },
                { label: 'تیشرت سنگین‌پنبه', cat: 'tshirt' },
                { label: 'بافت و پلیور', cat: 'knitwear' },
                { label: 'کالکشن پاییزه و زمستانه', cat: 'autumn-winter' },
              ].map((item) => (
                <li key={item.cat}>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'shop', category: item.cat })}
                    className="hover:text-[#1A1A1A] transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer service */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-[#1A1A1A]">خدمات مشتریان</h3>
            <ul className="space-y-2.5 text-sm text-[#5A5550]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'account', tab: 'orders' })}
                  className="hover:text-[#1A1A1A] transition-colors"
                >
                  پیگیری سفارش‌ها
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'account', tab: 'tickets' })}
                  className="hover:text-[#1A1A1A] transition-colors"
                >
                  درخواست تعویض سایز
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'account', tab: 'wishlist' })}
                  className="hover:text-[#1A1A1A] transition-colors"
                >
                  لیست علاقه‌مندی‌ها
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'contact' })}
                  className="hover:text-[#1A1A1A] transition-colors"
                >
                  تماس با ما و خرید حضوری
                </button>
              </li>
            </ul>
          </div>

          {/* Physical store & eNamad placeholder */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-[#1A1A1A]">فروشگاه حضوری و پشتیبانی</h3>
            <div className="space-y-3 text-sm text-[#5A5550]">
              <div className="flex items-start gap-2.5 leading-6">
                <MapPin className="w-4 h-4 shrink-0 mt-1 text-[#8C7A6B]" />
                <span>{contact.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 shrink-0 text-[#8C7A6B]" />
                <a
                  href={`tel:${contact.phone}`}
                  dir="ltr"
                  className="tabular-nums hover:text-[#1A1A1A] transition-colors"
                >
                  {contact.phone}
                </a>
              </div>
            </div>
            <div className="pt-2">
              <div className="inline-flex items-center gap-3 border border-[#DED8CE] bg-white px-4 py-2.5">
                <ShieldCheck className="w-6 h-6 text-[#8C7A6B] stroke-[1.4] shrink-0" />
                <div className="text-[11px] leading-5">
                  <div className="font-medium text-[#1A1A1A]">نماد اعتماد الکترونیکی</div>
                  <div className="text-[#78716A]">جایگاه رسمی ای‌نماد</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E4DFD7] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#78716A]">
          <p>© {new Date().getFullYear()} SAND MINIMALS (سند مینیمالز). تمامی حقوق محفوظ است.</p>
          <div className="flex items-center gap-3">
            <span>ارسال فوری به سراسر کشور</span>
            <span aria-hidden="true">·</span>
            <span>امکان تعویض سایز</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
