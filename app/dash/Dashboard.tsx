"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Bot, ChevronLeft, LockKeyhole, LogOut, Plus, Trash2 } from "lucide-react";
import { AssistantConversation } from "@/components/SiteAssistant";
import { serviceIds, services, type Bilingual, type Language, type Settings } from "@/lib/assistant-settings";
import styles from "./Dashboard.module.css";

const errors: Record<string, string> = {
  password: "كلمة السر غير صحيحة.",
  limited: "محاولات الدخول كثيرة. جرّب مرة ثانية بعد قليل.",
  session: "انتهت جلسة الدخول. حدّث الصفحة وسجّل دخولك مرة ثانية.",
  invalid: "راجع الحقول. حط رقم واتساب دولي صحيح، وتأكد من النصوص والأسعار.",
  storage: "تعذّر حفظ البيانات أو الوصول لها. جرّب مرة ثانية.",
  setup: "الدخول مو مفعّل. لازم تضبط كلمة سر اللوحة في إعدادات الخادم.",
};

async function dashboardRequest(data: object) {
  const response = await fetch("/api/dash", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), signal: AbortSignal.timeout(12000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(errors[result.error] ?? "تعذّر إكمال الطلب. جرّب مرة ثانية.");
}

function LocalizedFields({ value, label, maxLength, onChange, multiline = false }: {
  value: Bilingual; label: string; maxLength: number; onChange: (value: Bilingual) => void; multiline?: boolean;
}) {
  return <div className={styles.pair}>{(["ar", "en"] as const).map((lang) => {
    const props = { required: true, maxLength, dir: lang === "ar" ? "rtl" : "ltr", value: value[lang],
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...value, [lang]: event.target.value }) };
    return <label key={lang}>{label} · {lang === "ar" ? "عربي" : "English"}
      {multiline ? <textarea {...props} rows={3} /> : <input {...props} />}
    </label>;
  })}</div>;
}

export default function Dashboard({ settings, configured, ai, groq }: { settings?: Settings | null; configured: boolean; ai: boolean; groq?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState(settings);
  const [language, setLanguage] = useState<Language>("ar");
  const [previewVersion, setPreviewVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  async function submit(data: object, done: () => void) {
    if (locked.current) return;
    locked.current = true;
    setNotice("");
    setError("");
    setBusy(true);
    try { await dashboardRequest(data); done(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "تعذّر إكمال الطلب."); }
    finally { locked.current = false; setBusy(false); }
  }

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    void submit({ action: "login", password }, () => router.refresh());
  }

  return <main className={styles.page} dir="rtl" lang="ar">
    <header className={styles.header}>
      <Link href="/" aria-label="كويت ويبس"><Image src="/images/editorial/q8webs-logo-transparent.webp" alt="Q8WEBS" width={100} height={66} /></Link>
      <Link href="/" className={styles.back}>الموقع <ChevronLeft size={16} /></Link>
      {settings !== undefined && <button className={styles.secondary} disabled={busy} onClick={() => void submit({ action: "logout" }, () => router.refresh())}><LogOut size={17} /> خروج</button>}
    </header>
    {settings === undefined ? <section className={styles.login}>
      <LockKeyhole size={24} />
      <h1>لوحة التحكم</h1>
      {configured ? <form onSubmit={login}>
        <label>كلمة السر<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
        <button disabled={busy} className={styles.primary}>{busy ? "جاري الدخول…" : "دخول"}</button>
      </form> : <p>الدخول يحتاج تفعيل كلمة سر اللوحة على الخادم.</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section> : !draft ? <p className={styles.error} role="alert">{errors.storage}</p> : <>
      <div className={styles.intro}>
        <p>لوحة التحكم</p>
        <h1><Bot size={32} /> مساعد الموقع</h1>
        <p>عدّل الخدمات والأسعار والعروض، وجرّب الرد قبل النشر.</p>
        <span className={styles.status}>{groq ? <>Groq · <bdi>{groq}</bdi></> : ai ? "OpenAI · فهم الأسئلة" : "الردود المدمجة"}</span>
      </div>
      <div className={styles.layout}>
        <form className={styles.editor} onSubmit={(event) => {
          event.preventDefault();
          void submit({ action: "publish", settings: draft }, () => setNotice("تم النشر. المساعد يستخدم التحديث من الرد التالي."));
        }}>
          <fieldset className={styles.fields} disabled={busy}>
            <section className={styles.card} aria-labelledby="services-title">
              <h2 id="services-title">الخدمات والأسعار</h2>
              <p>خلّ السعر فاضي إذا تبي العميل يتواصل معاك للتسعير.</p>
              {serviceIds.map((id) => <div className={styles.service} key={id}>
                <h3>{services[id].name.ar}</h3>
                <label>ابتداءً من (د.ك)<input className={styles.price} type="text" inputMode="decimal" dir="ltr" pattern="[0-9]{1,7}([.][0-9]{1,3})?" maxLength={11} placeholder="—" value={draft.services[id].price}
                  onChange={(event) => setDraft({ ...draft, services: { ...draft.services, [id]: { ...draft.services[id], price: event.target.value } } })} /></label>
                <LocalizedFields label="وصف الخدمة" multiline maxLength={700} value={draft.services[id].description}
                  onChange={(description) => setDraft({ ...draft, services: { ...draft.services, [id]: { ...draft.services[id], description } } })} />
              </div>)}
            </section>
            <section className={styles.card} aria-labelledby="offers-title">
              <h2 id="offers-title">العروض</h2>
              <p>العرض ينتهي بنهاية التاريخ المحدد بتوقيت الكويت.</p>
              {draft.offers.map((offer, index) => <div className={styles.service} key={index}>
                <div className={styles.row}><h3>عرض {index + 1}</h3><button className={styles.secondary} type="button" onClick={() => setDraft({ ...draft, offers: draft.offers.filter((_, i) => i !== index) })}><Trash2 size={16} /> إزالة</button></div>
                <LocalizedFields label="تفاصيل العرض" multiline maxLength={500} value={offer.text}
                  onChange={(text) => setDraft({ ...draft, offers: draft.offers.map((entry, i) => i === index ? { ...entry, text } : entry) })} />
                <label>تاريخ الانتهاء (اختياري)<input type="date" dir="ltr" value={offer.expires} onChange={(event) => setDraft({ ...draft, offers: draft.offers.map((entry, i) => i === index ? { ...entry, expires: event.target.value } : entry) })} /></label>
              </div>)}
              <button type="button" className={styles.secondary} disabled={draft.offers.length >= 6}
                onClick={() => setDraft({ ...draft, offers: [...draft.offers, { text: { ar: "", en: "" }, expires: "" }] })}><Plus size={17} /> أضف عرض</button>
            </section>
            <section className={styles.card} aria-labelledby="contact-title">
              <h2 id="contact-title">التواصل</h2>
              <label>رقم واتساب مع رمز الدولة<input required type="tel" inputMode="tel" dir="ltr" maxLength={16} value={draft.whatsapp} onChange={(event) => setDraft({ ...draft, whatsapp: event.target.value })} /></label>
              <LocalizedFields label="رسالة واتساب الجاهزة" multiline maxLength={300} value={draft.handoff} onChange={(handoff) => setDraft({ ...draft, handoff })} />
            </section>
            <div className={styles.publish}>
              <button className={styles.primary}>{busy ? "جاري النشر…" : "نشر التغييرات"}</button>
              {notice && <p role="status">{notice}</p>}
              {error && <p className={styles.error} role="alert">{error}</p>}
            </div>
          </fieldset>
        </form>
        <aside className={styles.preview}>
          <div className={styles.row}>
            <h2>معاينة الرد</h2>
            <button type="button" className={styles.secondary} onClick={() => setLanguage(language === "ar" ? "en" : "ar")}>{language === "ar" ? "English" : "عربي"}</button>
            <button type="button" className={styles.secondary} onClick={() => setPreviewVersion((value) => value + 1)}>محادثة جديدة</button>
          </div>
          {!groq && <p>لتجربة محادثة Groq، أضف <code>GROQ_API_KEY</code> في إعدادات الاستضافة وأعد النشر. <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">صفحة مفاتيح Groq ↗</a></p>}
          <AssistantConversation key={language + previewVersion} lang={language} contact={draft} preview={draft} />
        </aside>
      </div>
    </>}
  </main>;
}
