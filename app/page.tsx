import Header from "@/components/Header";
import Hero from "@/components/Hero";
import EditorialExperience from "@/components/EditorialExperience";
import Footer from "@/components/Footer";
import SiteAssistant from "@/components/SiteAssistant";
import { defaults } from "@/lib/assistant-settings";
import { getSettings } from "@/lib/site-storage";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { whatsapp, handoff } = await getSettings().catch(() => defaults);
  return (
    <div className="editorial-site">
      <Header />
      <main id="main-content">
        <Hero />
        <EditorialExperience whatsapp={whatsapp} />
      </main>
      <Footer />
      <SiteAssistant contact={{ whatsapp, handoff }} />
    </div>
  );
}
