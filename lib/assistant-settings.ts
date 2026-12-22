export const serviceIds = ["website", "app", "store", "software", "assistant"] as const;
export type ServiceId = typeof serviceIds[number];
export type Language = "ar" | "en";
export type Bilingual = Record<Language, string>;

export const services: Record<ServiceId, { name: Bilingual; followUp: Bilingual }> = {
  website: { name: { ar: "تصميم المواقع", en: "Website design" }, followUp: { ar: "تبي موقع تعريفي أو متجر إلكتروني؟", en: "Are you looking for a business website or an online store?" } },
  app: { name: { ar: "تطبيقات الموبايل", en: "Mobile apps" }, followUp: { ar: "شنو أهم وظيفة تبيها بالتطبيق؟", en: "What is the main thing your app should do?" } },
  store: { name: { ar: "المتاجر الإلكترونية", en: "Online stores" }, followUp: { ar: "شنو نوع المنتجات اللي تبي تبيعها؟", en: "What kind of products will you sell?" } },
  software: { name: { ar: "الأنظمة المخصصة", en: "Custom software" }, followUp: { ar: "شنو العملية اللي تبي النظام ينظّمها؟", en: "Which business process would you like to manage?" } },
  assistant: { name: { ar: "مساعدات المواقع", en: "Website assistants" }, followUp: { ar: "شنو أكثر سؤال يوصلك من عملاء موقعك؟", en: "What do customers ask about most on your site?" } },
};

export type Settings = {
  whatsapp: string;
  handoff: Bilingual;
  services: Record<ServiceId, { description: Bilingual; price: string }>;
  offers: { text: Bilingual; expires: string }[];
};

export const defaults: Settings = {
  whatsapp: "96555512344",
  handoff: { ar: "هلا كويت ويبس، ودي أتكلم معاكم عن مشروعي.", en: "Hi Q8 Webs, I’d like to discuss my project." },
  services: {
    website: { price: "", description: { ar: "نصمّم ونطوّر مواقع تعريفية متجاوبة مع الموبايل والكمبيوتر، وندعم العربي والإنجليزي.", en: "We design and build responsive business websites in Arabic and English." } },
    app: { price: "", description: { ar: "نصمّم ونطوّر تطبيقات موبايل للآيفون والأندرويد حسب فكرة مشروعك.", en: "We design and develop iOS and Android apps around your project." } },
    store: { price: "", description: { ar: "نسوّي متاجر إلكترونية بتصميم خاص، مع إمكانية ربط الدفع والخدمات.", en: "We build online stores with custom design and payment and service integrations." } },
    software: { price: "", description: { ar: "نطوّر أنظمة تناسب شغلك، مثل إدارة الحجوزات ولوحات التحكم.", en: "We build systems for your business, such as booking tools and dashboards." } },
    assistant: { price: "", description: { ar: "نضيف مساعد محادثة لموقعك يجاوب عن خدماتك ويوجّه العميل للواتساب عند الحاجة، مع لوحة لتعديل المعلومات.", en: "We build website chat assistants with a dashboard for editing business information and a WhatsApp handoff." } },
  },
  offers: [],
};

export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid object");
  return value as Record<string, unknown>;
}

function field(value: unknown, max: number, required = true) {
  if (typeof value !== "string" || value.length > max || (required && !value.trim())) throw new Error("Invalid field");
  return value.trim();
}

function bilingual(value: unknown, max: number): Bilingual {
  const data = record(value);
  return { ar: field(data.ar, max), en: field(data.en, max) };
}

export function parseSettings(value: unknown): Settings {
  const data = record(value);
  const whatsapp = field(data.whatsapp, 16).replace(/^\+/, "");
  if (!/^[1-9]\d{7,14}$/.test(whatsapp)) throw new Error("Invalid WhatsApp number");
  const entries = record(data.services);
  const configured = { ...defaults.services };
  for (const id of serviceIds) {
    const entry = record(entries[id]);
    const price = field(entry.price, 12, false);
    if (price && (!/^\d{1,7}(\.\d{1,3})?$/.test(price) || Number(price) <= 0)) throw new Error("Invalid price");
    configured[id] = { price, description: bilingual(entry.description, 700) };
  }
  if (!Array.isArray(data.offers) || data.offers.length > 6) throw new Error("Invalid offers");
  const offers = data.offers.map((value) => {
    const offer = record(value);
    const expires = field(offer.expires, 10, false);
    if (expires) {
      const date = new Date(expires + "T00:00:00Z");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(expires) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== expires) throw new Error("Invalid date");
    }
    return { text: bilingual(offer.text, 500), expires };
  });
  return { whatsapp, handoff: bilingual(data.handoff, 300), services: configured, offers };
}
