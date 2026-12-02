import { SignatureHero } from "../components/home/signature-hero";
import { HomeSections } from "../components/home/home-sections";
import { pageMetadata } from "../lib/seo";

export const metadata = pageMetadata({
  title: "Growexa",
  description:
    "Turn conversations into customers. Automatically. AI-powered automation, creator collaboration, and Lead CRM for agencies and businesses.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <SignatureHero />
      <HomeSections />
    </>
  );
}
