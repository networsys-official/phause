import { z } from "zod";

export const siteMetadataSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  canonical: z.string().min(1),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
});

export const liveSiteDefaults = siteMetadataSchema.parse({
  title: "Phause | Phishing Simulation & Security Awareness",
  description: "Run authorised phishing simulations, understand employee engagement and strengthen security awareness with Phause campaign management, reporting and training tools.",
  canonical: "https://phause.com",
  ogTitle: "Phause | Phishing Simulation & Security Awareness",
  ogDescription: "Run authorised phishing simulations, understand employee engagement and strengthen security awareness with Phause campaign management, reporting and training tools.",
});

export const homeHeroSeed = {
  eyebrow: "PHISHING SIMULATION & SECURITY AWARENESS",
  title: "Turn phishing awareness into measurable security readiness.",
  description: "Phishing is a people problem as much as a technology problem. Phause helps your organisation run authorised simulations, understand employee interactions and turn campaign findings into practical security-awareness action.",
  ctaPrimary: "Create an Account",
  ctaSecondary: "Explore the Platform",
  ctaPrimaryHref: "/registration",
  ctaSecondaryHref: "/services",
};

export const defaultNavigationSeed = {
  key: "main",
  label: "Main navigation",
  items: [
    { key: "platform", label: "Platform", href: "/services", position: 0 },
    { key: "platform-overview", parentKey: "platform", label: "Platform Overview", href: "/services", position: 1 },
    { key: "how-it-works", parentKey: "platform", label: "How It Works", href: "/how-it-works", position: 2 },
    { key: "solutions", label: "Solutions", href: "/solutions", position: 3 },
    { key: "pricing", label: "Pricing", href: "/subscription", position: 4 },
    { key: "resources", label: "Resources", href: "/blog", position: 5 },
    { key: "resources-index", parentKey: "resources", label: "Resources", href: "/blog", position: 6 },
    { key: "knowledge-base", parentKey: "resources", label: "Knowledge Base", href: "/knowledge-base", position: 7 },
    { key: "faqs", parentKey: "resources", label: "FAQs", href: "/faq", position: 8 },
    { key: "company", label: "Company", href: "/about", position: 9 },
    { key: "about-us", parentKey: "company", label: "About Us", href: "/about", position: 10 },
    { key: "contact-us", parentKey: "company", label: "Contact Us", href: "/contact", position: 11 },
  ] satisfies Array<{ key: string; parentKey?: string; label: string; href: string; position: number }>,
};

export const defaultFooterSeed = {
  title: "Phause",
  description: liveSiteDefaults.description,
  copyright: "Strengthen. Aware. Defend.",
  links: [
    { label: "Home", href: "/", position: 0 },
    { label: "About Us", href: "/about", position: 1 },
    { label: "Services", href: "/services", position: 2 },
    { label: "Blog", href: "/blog", position: 3 },
    { label: "Knowledge Base", href: "/knowledge-base", position: 4 },
    { label: "FAQ", href: "/faq", position: 5 },
    { label: "Subscription", href: "/subscription", position: 6 },
  ],
};
