import { serviceIds, type ServiceId } from "./assistant-settings";

export type Conversation = { name?: string; askedName?: boolean; service?: ServiceId };

export function normalize(text: string) {
  return text.toLowerCase().replace(/[أإآ]/g, "ا").replace(/\p{M}/gu, "");
}

function cleanName(value: unknown) {
  if (typeof value !== "string" || value.length > 42) return undefined;
  const name = value.trim().replace(/\s+/g, " ");
  return /^[\p{L}\p{M}]+(?:[ '-][\p{L}\p{M}]+){0,3}$/u.test(name) ? name : undefined;
}

export function parseConversation(value: unknown): Conversation {
  if (!value || typeof value !== "object") return {};
  const state = value as Conversation;
  return {
    name: cleanName(state.name),
    askedName: state.askedName === true,
    service: state.service && serviceIds.includes(state.service) ? state.service : undefined,
  };
}

export function socialIntent(text: string) {
  if (/^(?:(?:هلا(?: والله)?|مرحبا|السلام عليكم|اهلا|hi|hey|hello)[\s،,!]+)?(?:شلونك|شخبارك|كيف الحال|كيف حالك|كيفك|how(?: are you|'s it going))[ !؟.!،,?]*$/iu.test(text)) return "wellbeing";
  if (/^(هلا( والله)?|هلا وغلا|مرحبا|السلام عليكم|اهلا( وسهلا)?|صباح الخير|مسا الخير|hi|hey|hello|good morning)[ !؟.!،,]*$/iu.test(text)) return "greeting";
  if (/^(مع السلام[هة]|في امان الله|باي|bye|goodbye|see you)[ !؟.!،,]*$/iu.test(text)) return "farewell";
  if (/^(شكرا( لك)?|مشكور|يعطيك العافي[هة]|تسلم|thank(s| you)( so much)?)[ !؟.!،,]*$/iu.test(text)) return "thanks";
  if (/^(شلونك|شخبارك|علومك|كيف حالك|how are you|كيفك)[ !؟.!،,?]*$/iu.test(text)) return "wellbeing";
  if (/^(تخطى|تخطي|ما ابي|مابي|بدون اسم|skip|prefer not to say|no thanks)[ !؟.!،,]*$/iu.test(text)) return "skip";
}

export function introducedName(text: string, asked: boolean) {
  const explicit = /^(?:اسمي|إسمي|انا|أنا|my name is|i am|i['’]m)\s+(.+?)[.!،,]?$/iu.exec(text)?.[1];
  if (!explicit && !asked) return undefined;
  const candidate = cleanName((explicit ?? text).replace(/[.!،,]$/, ""));
  const normalized = normalize(candidate ?? "");
  if (!candidate || normalized.length < 3 || /(?:^| )(?:ابي|تبي|ابغي|شلون|شنو|انا|ودي|مو|ما|نعم|لا|ممكن|عندكم|عندك|تمام|اي|مادري|اجل|طيب|اشلون|زين|want|need|looking|can|what|not|no|yes|test|ok|price|cost)(?: |$)/iu.test(normalized) ||
    /^(.)\1+$/u.test(normalized) || /خرابيط|هلا|مرحبا|asdf|qwerty|^[bcdfghjklmnpqrstvwxyz]+$/iu.test(normalized)) return undefined;
  return candidate;
}

const spellings: [ServiceId, string[]][] = [
  ["website", ["موقع", "ويبسايت", "website"]],
  ["app", ["تطبيق", "ابلكيشن", "application"]],
  ["store", ["متجر"]],
];

function oneEdit(left: string, right: string) {
  if (Math.abs(left.length - right.length) > 1) return false;
  if (left.length === right.length) {
    const changes = [...left].map((letter, index) => letter !== right[index] ? index : -1).filter((index) => index >= 0);
    return changes.length === 1 || (changes.length === 2 && changes[1] === changes[0] + 1 &&
      left[changes[0]] === right[changes[1]] && left[changes[1]] === right[changes[0]]);
  }
  const [short, long] = left.length < right.length ? [left, right] : [right, left];
  return [...long].some((_, index) => long.slice(0, index) + long.slice(index + 1) === short);
}

export function probableService(text: string) {
  const tokens = text.match(/\p{L}+/gu) ?? [];
  return spellings.find(([, words]) => words.some((word) => tokens.some((token) => token.length >= 3 && oneEdit(token, word))))?.[0];
}
