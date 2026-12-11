import { Breadcrumbs } from "@/components/breadcrumbs";
import { buildMetadata } from "@/lib/seo/metadata";
import { routes } from "@/lib/seo/routes";
import { SITE_NAME } from "@/lib/site";

export const metadata = buildMetadata({
  title: "About",
  description: "About FindMy.tech: an independently run site for discovering and comparing SaaS software.",
  path: routes.about(),
});

export default function About() {
  return (
    <section className="section">
      <div className="container prose">
        <Breadcrumbs items={[{ name: "About", path: routes.about() }]} />
        <span className="eyebrow">About</span>
        <h1>About {SITE_NAME}</h1>
        <div className="panel">
          <p>{SITE_NAME} helps you discover and compare SaaS products, with pricing and facts checked against each vendor&apos;s official pages.</p>
          <p>The site is independently run. A fuller about page is coming soon.</p>
        </div>
      </div>
    </section>
  );
}
