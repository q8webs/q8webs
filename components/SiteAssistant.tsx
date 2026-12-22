"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Headphones, MessageCircle, Send, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { defaults, whatsappLink, type Language, type Settings } from "@/lib/assistant-settings";
import type { Conversation } from "@/lib/assistant-conversation";
import type { GroqIssue } from "@/lib/assistant-groq";
import { useLanguage } from "./LanguageContext";
import styles from "./SiteAssistant.module.css";

type Entry = { role: "user" | "assistant"; text: string };
type Contact = Pick<Settings, "whatsapp" | "handoff">;
const issueText: Record<GroqIssue, Record<Language, string>> = {
  "missing-key": { ar: "المفتاح مو موجود على الخادم", en: "API key missing on server" },
  credentials: { ar: "Groq رفض المفتاح أو صلاحياته", en: "Groq rejected the key or its permissions" },
  quota: { ar: "وصلت لحد استخدام Groq", en: "Groq usage limit reached" },
  model: { ar: "Groq رفض الطلب أو النموذج المحدد", en: "Groq rejected the request or model" },
  "invalid-response": { ar: "رد Groq ما اجتاز التحقق", en: "Groq reply failed validation" },
  unavailable: { ar: "تعذّر الاتصال بـ Groq حالياً", en: "Groq is temporarily unavailable" },
  "site-limit": { ar: "بلغت حد الموقع أو تعذّر التحقق منه", en: "Site limit reached or unavailable" },
};

export function AssistantConversation({ lang, contact, preview, onClose }: {
  lang: Language;
  contact: Contact;
  preview?: Settings;
  onClose?: () => void;
}) {
  const [messages, setMessages] = useState<Entry[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [source, setSource] = useState<"groq" | "fallback" | null>(null);
  const [issue, setIssue] = useState<GroqIssue | null>(null);
  const [conversation, setConversation] = useState<Conversation>({});
  const scroll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const sending = useRef(false);
  const ar = lang === "ar";
  const title = ar ? "مساعد كويت ويبس" : "Q8 Webs assistant";
  const greeting = ar ? "هلا والله! أنا مساعد كويت ويبس. نقدر نتكلم عن فكرتك أو تشوف شنو نسوّي. شلون أقدر أساعدك؟" : "Hi! I’m the Q8 Webs assistant. We can talk through your project or explore what we do. How can I help?";

  useEffect(() => { if (onClose) input.current?.focus({ preventScroll: true }); }, [onClose]);
  useEffect(() => { if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [messages, pending, error]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending.current) return;
    sending.current = true;
    const next: Entry[] = [...messages, { role: "user", text }];
    setMessages(next);
    setDraft("");
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, messages: next.slice(-9), preview, conversation }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessages([...next, { role: "assistant", text: result.text }]);
      setLink(result.link);
      setConversation(result.conversation ?? {});
      if (preview) {
        setSource(result.source === "groq" ? "groq" : "fallback");
        setIssue(result.issue && Object.hasOwn(issueText, result.issue) ? result.issue : null);
      }
    } catch (cause) {
      setMessages(messages);
      setDraft((value) => value || text);
      setError(cause instanceof Error && cause.message === "settings" ?
        (ar ? "راجع الحقول الناقصة قبل تجربة المعاينة." : "Complete the required fields before previewing.") :
        (ar ? "تعذّر إرسال الرسالة. جرّب مرة ثانية أو كلمنا على واتساب." : "Couldn’t send your message. Try again or reach us on WhatsApp."));
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return <section className={styles.conversation} dir={ar ? "rtl" : "ltr"} lang={lang} aria-label={title}>
    <div className={styles.top}>
      <Face />
      <div><h2>{title}</h2><span>{source === "groq" ? (ar ? "آخر رد من Groq" : "Last reply from Groq") :
        source === "fallback" ? (ar ? "رد احتياطي" : "Built-in reply") + (issue ? " · " + issueText[issue][lang] : "") :
        (ar ? "مساعد آلي لخدماتنا" : "Automated service assistant")}</span></div>
      {onClose && <button type="button" className={styles.close} aria-label={ar ? "إغلاق المحادثة" : "Close chat"} onClick={onClose}><X size={20} /></button>}
    </div>
    <div ref={scroll} className={styles.log} role="log" aria-label={ar ? "الرسائل" : "Messages"}>
      <p className={styles.answer}>{greeting}</p>
      {messages.map((message, index) => <p dir="auto" key={index} className={message.role === "user" ? styles.question : styles.answer}>{message.text}</p>)}
      {pending && <p className={styles.typing}>{ar ? "المساعد يكتب…" : "Assistant is typing…"}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
    <form className={styles.composer} onSubmit={send}>
      <input ref={input} aria-label={ar ? "رسالتك" : "Your message"} placeholder={ar ? "اكتب سؤالك…" : "Type your question…"} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={600} />
      <button aria-label={ar ? "إرسال" : "Send"} disabled={pending || !draft.trim()}><Send size={19} /></button>
    </form>
    {(link || error) && <a className={styles.handoff} href={link ?? whatsappLink(contact.whatsapp, contact.handoff[lang])} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} />{ar ? "تواصل مع الفريق على واتساب" : "Chat with the team on WhatsApp"}</a>}
  </section>;
}

function Face() {
  return <span className={styles.face} aria-hidden="true">
    <Headphones size={24} />
    <Image src="/images/editorial/support-avatar.webp" alt="" width={64} height={64} onError={(event) => { event.currentTarget.hidden = true; }} />
  </span>;
}

export default function SiteAssistant({ contact = defaults }: { contact?: Contact }) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const close = useCallback(() => { setOpen(false); launcher.current?.focus(); }, []);
  return <div className={styles.widget} onKeyDown={(event) => {
    if (open && event.key === "Escape") { event.stopPropagation(); close(); }
  }}>
    <AnimatePresence initial={false}>
      {open && <motion.div id="site-assistant" className={styles.popover}
        initial={{ opacity: 0, y: reduceMotion ? 0 : 18, scale: reduceMotion ? 1 : .94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: reduceMotion ? 0 : 12, scale: reduceMotion ? 1 : .97 }}
        transition={{ duration: reduceMotion ? 0 : .24 }}>
        <AssistantConversation key={lang} lang={lang} contact={contact} onClose={close} />
      </motion.div>}
    </AnimatePresence>
    <button ref={launcher} type="button" aria-expanded={open} aria-controls={open ? "site-assistant" : undefined}
      aria-label={lang === "ar" ? (open ? "إغلاق مساعد كويت ويبس" : "افتح مساعد كويت ويبس") : (open ? "Close Q8 Webs assistant" : "Open Q8 Webs assistant")}
      className={styles.launcher} onClick={() => setOpen(!open)}>{open ? <X size={26} /> : <Face />}</button>
  </div>;
}
