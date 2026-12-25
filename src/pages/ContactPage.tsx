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
      <Reveal className="space-y-3 pb-10 border-b border-[#E3DBCC]">
        <div className="text-xs text-[#765836]">تماس و خرید حضوری</div>
        <h1 className="text-3xl font-semibold text-[#1C211D]">ارتباط با SAND MINIMALS</h1>
        <p className="text-sm text-[#4E5249] max-w-xl leading-7">
          برای مشاوره سایزبندی، پیگیری سفارش‌ها یا بازدید حضوری از کالکشن جدید، همکاران ما از طریق واتساپ و فروشگاه تهران پاسخگوی شما هستند.
        </p>
      </Reveal>

      <StaggerGroup stagger={0.1} className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
        <StaggerItem className="bg-[#ECE6DB] p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#765836] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1C211D]">نشانی فروشگاه حضوری</h2>
              <p className="text-sm text-[#454A42] leading-7">{contact.address}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#765836] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1C211D]">ساعت کاری</h2>
              <p className="text-sm text-[#454A42] leading-7">
                شنبه تا پنج‌شنبه: {contact.hoursSatThu} · جمعه‌ها: {contact.hoursFri}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#765836] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#1C211D]">ارسال فوری سراسری</h2>
              <p className="text-sm text-[#454A42] leading-7">{policies.shipping}</p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem className="border border-[#D7CEC0] p-5 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-[#1C211D]" />
              <div>
                <div className="text-xs text-[#69675E]">شماره تماس و پشتیبانی</div>
                <a
                  href={`tel:${contact.phone}`}
                  dir="ltr"
                  className="text-lg font-semibold tabular-nums text-[#1C211D]"
                >
                  {contact.phone}
                </a>
              </div>
            </div>
            <p className="text-sm text-[#4E5249] leading-7">
              سریع‌ترین راه برای دریافت راهنمای سایز دقیق بر اساس قد و وزن یا هماهنگی خرید حضوری، ارسال پیام مستقیم در واتساپ است.
            </p>
          </div>

          <div className="space-y-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 bg-[#1C211D] text-white py-3.5 px-6 text-sm font-medium hover:bg-[#2D4739] active:scale-[0.985] transition-all duration-150"
            >
              <MessageCircle className="w-4 h-4" />
              <span>گفتگوی مستقیم در واتساپ</span>
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 border border-[#C5B9A7] text-[#1C211D] py-2.5 px-6 text-xs font-medium hover:border-[#1C211D] transition-colors"
            >
              <Instagram className="w-4 h-4 stroke-[1.5]" />
              <span>صفحه اینستاگرام سند مینیمالز</span>
            </a>
          </div>
        </StaggerItem>
      </StaggerGroup>

      {/* Dynamic FAQs & Policies */}
      <Reveal className="mt-12 pt-10 border-t border-[#E3DBCC] grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="space-y-1">
            <div className="text-xs text-[#765836]">پرسش‌های پرتکرار</div>
            <h2 className="text-lg font-semibold text-[#1C211D]">سوالات متداول مشتریان</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div key={faq.q} className="bg-[#F6F3ED] border border-[#E3DBCC] p-4 space-y-1.5">
                <h3 className="text-sm font-medium text-[#1C211D]">{faq.q}</h3>
                <p className="text-xs text-[#4E5249] leading-6">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-1">
            <div className="text-xs text-[#765836]">ضمانت و شفافیت</div>
            <h2 className="text-lg font-semibold text-[#1C211D]">قوانین تعویض و حریم خصوصی</h2>
          </div>
          <div className="border border-[#D7CEC0] p-5 space-y-4 text-xs leading-6 text-[#454A42]">
            <div className="space-y-1">
              <div className="font-semibold text-[#1C211D]">تعویض سایز و مرجوعی</div>
              <p>{policies.returns}</p>
            </div>
            <div className="pt-3 border-t border-[#E3DBCC] space-y-1">
              <div className="font-semibold text-[#1C211D]">حریم خصوصی</div>
              <p>{policies.privacy}</p>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
