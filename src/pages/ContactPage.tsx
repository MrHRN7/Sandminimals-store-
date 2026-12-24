import { Clock, Instagram, MapPin, MessageCircle, Phone, Truck } from 'lucide-react';
import { Reveal, StaggerGroup, StaggerItem } from '../components/MotionPrimitives.tsx';
import {
  normalizeInstagramUrl,
  normalizeWhatsappUrl,
  usePublicSettings,
} from '../lib/publicSettings.ts';
import { usePageSeo } from '../lib/seo.ts';

export function ContactPage() {
  const settings = usePublicSettings();
  const { contact, faqs, policies } = settings;
  const whatsappUrl = normalizeWhatsappUrl(contact.whatsapp);
  const instagramUrl = normalizeInstagramUrl(contact.instagram);

  usePageSeo({
    title: 'تماس با ما و خرید حضوری در تهران | SAND MINIMALS - sandminimals',
    description: `نشانی فروشگاه حضوری سند مینیمالز در تهران (${contact.address})، ساعات کاری و شماره پشتیبانی ${contact.phone}.`,
    canonicalPath: '/contact',
    ogType: 'website',
  });

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16">
      <Reveal className="space-y-3 pb-10 border-b border-[#EFECE6]">
        <div className="text-xs text-[#8C7A6B]">تماس و خرید حضوری</div>
        <h1 className="text-3xl font-semibold text-[#1A1A1A]">ارتباط با SAND MINIMALS</h1>
        <p className="text-sm text-[#5A5550] max-w-xl leading-7">
          برای مشاوره سایزبندی، پیگیری سفارش‌ها یا بازدید حضوری از کالکشن جدید، همکاران ما از طریق واتساپ و فروشگاه تهران پاسخگوی شما هستند.
        </p>
      </Reveal>

      <StaggerGroup stagger={0.1} className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
        <StaggerItem className="bg-[#F7F5F2] p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#8C7A6B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1A1A1A]">نشانی فروشگاه حضوری</h2>
              <p className="text-sm text-[#4A4A4A] leading-7">{contact.address}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#8C7A6B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1A1A1A]">ساعت کاری</h2>
              <p className="text-sm text-[#4A4A4A] leading-7">
                شنبه تا پنج‌شنبه: {contact.hoursSatThu} · جمعه‌ها: {contact.hoursFri}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#8C7A6B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1A1A1A]">ارسال فوری سراسری</h2>
              <p className="text-sm text-[#4A4A4A] leading-7">{policies.shipping}</p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem className="border border-[#E4DFD7] p-5 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-[#1A1A1A]" />
              <div>
                <div className="text-xs text-[#78716A]">شماره تماس و پشتیبانی</div>
                <a
                  href={`tel:${contact.phone}`}
                  dir="ltr"
                  className="text-lg font-semibold tabular-nums text-[#1A1A1A]"
                >
                  {contact.phone}
                </a>
              </div>
            </div>
            <p className="text-sm text-[#5A5550] leading-7">
              سریع‌ترین راه برای دریافت راهنمای سایز دقیق بر اساس قد و وزن یا هماهنگی خرید حضوری، ارسال پیام مستقیم در واتساپ است.
            </p>
          </div>

          <div className="space-y-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 bg-[#1A1A1A] text-white py-3.5 px-6 text-sm font-medium hover:bg-[#333333] active:scale-[0.985] transition-all duration-150"
            >
              <MessageCircle className="w-4 h-4" />
              <span>گفتگوی مستقیم در واتساپ</span>
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 border border-[#DED8CE] text-[#1A1A1A] py-2.5 px-6 text-xs font-medium hover:border-[#1A1A1A] transition-colors"
            >
              <Instagram className="w-4 h-4 stroke-[1.5]" />
              <span>صفحه اینستاگرام سند مینیمالز</span>
            </a>
          </div>
        </StaggerItem>
      </StaggerGroup>

      {/* Dynamic FAQs & Policies */}
      <Reveal className="mt-12 pt-10 border-t border-[#EFECE6] grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="space-y-1">
            <div className="text-xs text-[#8C7A6B]">پرسش‌های پرتکرار</div>
            <h2 className="text-lg font-semibold text-[#1A1A1A]">سوالات متداول مشتریان</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div key={faq.q} className="bg-[#FAF8F5] border border-[#EFECE6] p-4 space-y-1.5">
                <h3 className="text-sm font-medium text-[#1A1A1A]">{faq.q}</h3>
                <p className="text-xs text-[#5A5550] leading-6">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-1">
            <div className="text-xs text-[#8C7A6B]">ضمانت و شفافیت</div>
            <h2 className="text-lg font-semibold text-[#1A1A1A]">قوانین تعویض و حریم خصوصی</h2>
          </div>
          <div className="border border-[#E4DFD7] p-5 space-y-4 text-xs leading-6 text-[#4A4A4A]">
            <div className="space-y-1">
              <div className="font-semibold text-[#1A1A1A]">تعویض سایز و مرجوعی</div>
              <p>{policies.returns}</p>
            </div>
            <div className="pt-3 border-t border-[#EFECE6] space-y-1">
              <div className="font-semibold text-[#1A1A1A]">حریم خصوصی</div>
              <p>{policies.privacy}</p>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
