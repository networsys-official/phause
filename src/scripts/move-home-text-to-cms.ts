/**
 * Run once. Copies the Home page text that used to be written in the code into the CMS.
 * It only fills empty fields and adds missing sections. It never replaces your text.
 */
import { PageBlockType, PrismaClient, Prisma } from "@prisma/client";

const prisma = new PrismaClient();
type Props = Record<string, unknown>;

const isEmpty = (value: unknown) => value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

const panel: Props = {
  panelTitle: "Live Threat Dashboard",
  panelStatus: "All systems protected",
  panelRows: [
    { label: "Firewall Integrity", value: "100" },
    { label: "Intrusion Prevention", value: "98" },
    { label: "Data Encryption", value: "100" },
    { label: "Endpoint Defense", value: "96" },
  ],
};

const stats = [
  { value: "1", label: "Connected workflow" },
  { value: "5", label: "Programme stages" },
  { value: "24", label: "Published FAQs" },
  { value: "4", label: "Practical guides" },
];

// `fill`: added to an existing section when empty. `create`: used only when the section is missing.
const sections: Array<{ type: PageBlockType; fill: Props; create: Props; after?: PageBlockType }> = [
  {
    type: "HOME_PHILOSOPHY",
    after: "CUSTOM_SECTION",
    fill: { eyebrow: "Our Philosophy", title: "Security is not a product. It's a mindset.", subtitle: "Three core principles guide everything we build, ship, and defend." },
    create: {},
  },
  {
    type: "HOME_REASONS",
    after: "HOME_PHILOSOPHY",
    fill: { eyebrow: "Why Choose Us", title: "Why the world's best teams choose Phause", stats },
    create: {
      items: [
        { title: "More controlled campaign planning", description: "Choose eligible recipients, target a department segment or use a sample percentage and review the settings before delivery." },
        { title: "More useful reporting conversations", description: "Use campaign metrics and risk indicators to explain patterns and the next awareness step to stakeholders." },
      ],
    },
  },
  {
    type: "HOME_PROCESS",
    after: "HOME_REASONS",
    fill: { eyebrow: "Working Process" },
    create: {
      title: "From vulnerable to bulletproof in 4 steps",
      items: [
        { title: "Prepare", description: "Set up employee records and confirm which employees are authorised and eligible." },
        { title: "Choose", description: "Select a saved template or create a message that matches the learning objective." },
        { title: "Configure", description: "Choose the target audience and delivery approach, then review the campaign settings." },
        { title: "Learn", description: "Review campaign activity and use reports and training records to plan the next step." },
      ],
    },
  },
  {
    type: "HOME_CTA",
    fill: {},
    create: {
      title: "See smarter security in action.",
      description: "Discover how Phause can help your team detect threats, simplify operations, and choose the right protection for your needs.",
      buttonText: "Book a demo",
      buttonLink: "#register",
    },
  },
];

function filled(props: Props, extra: Props) {
  const next = { ...props };
  const added: string[] = [];
  for (const [key, value] of Object.entries(extra)) {
    if (isEmpty(next[key])) {
      next[key] = value;
      added.push(key);
    }
  }
  return { next, added };
}

async function main() {
  const page = await prisma.page.findFirst({
    where: { slug: "home", deletedAt: null },
    include: { blocks: { where: { deletedAt: null }, orderBy: { order: "asc" } } },
  });
  if (!page) throw new Error("No Home page found in this database.");

  const blocks = page.blocks.map((block) => ({ id: block.id as string | null, type: block.type, props: (block.props ?? {}) as Props, changed: false }));

  const about = blocks.find((block) => block.type === "CUSTOM_SECTION" && (block.props.variant === "challenge" || Number(block.props.position) === 1));
  if (about) {
    const { next, added } = filled(about.props, panel);
    if (added.length) Object.assign(about, { props: next, changed: true });
    console.log(`Dashboard card: ${added.length ? `added ${added.join(", ")}` : "already in CMS"}`);
  }

  for (const section of sections) {
    let block = blocks.find((item) => item.type === section.type || (section.type === "HOME_CTA" && item.type === "CTA"));
    if (!block) {
      block = { id: null, type: section.type, props: { ...section.create, ...section.fill, visibility: true }, changed: true };
      const before = section.after ? blocks.map((item) => item.type).indexOf(section.after) : -1;
      blocks.splice(before >= 0 ? before + 1 : blocks.length, 0, block);
      console.log(`${section.type}: created`);
      continue;
    }
    const { next, added } = filled(block.props, section.fill);
    if (added.length) Object.assign(block, { props: next, changed: true });
    console.log(`${section.type}: ${added.length ? `added ${added.join(", ")}` : "already in CMS"}`);
  }

  await prisma.$transaction(
    blocks.map((block, order) => {
      const props = block.props as Prisma.InputJsonValue;
      return block.id
        ? prisma.pageBlock.update({ where: { id: block.id }, data: { order, ...(block.changed ? { props } : {}) } })
        : prisma.pageBlock.create({ data: { pageId: page.id, type: block.type, order, props, version: 1 } });
    }),
  );
  console.log("Done.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
