import type { Metadata } from "next";
import { dashConfigured, isAdmin } from "@/lib/dash-auth";
import { aiConfigured } from "@/lib/assistant-reply";
import { groqConfigured, groqModel } from "@/lib/assistant-groq";
import { getSettings } from "@/lib/site-storage";
import Dashboard from "./Dashboard";

export const metadata: Metadata = {
  title: "لوحة التحكم | Q8WEBS",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashPage() {
  const settings = await isAdmin() ? await getSettings().catch(() => null) : undefined;
  return <Dashboard key={settings === undefined ? "login" : settings === null ? "unavailable" : "signed-in"}
    settings={settings} configured={dashConfigured()} ai={Boolean(settings) && aiConfigured()}
    groq={settings && groqConfigured() ? groqModel() : undefined} />;
}
