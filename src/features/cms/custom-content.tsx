import Link from "next/link";

type Props = Record<string, unknown>;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const safeHref = (value: unknown) => (/^(\/|https?:\/\/|mailto:|tel:|#)/i.test(text(value)) ? text(value) : "/contact");

function fieldsOf(props: Props) {
  if (!Array.isArray(props.customFields)) return [];
  return (props.customFields as Array<Props | null>)
    .map((field) => ({ label: text(field?.label), value: text(field?.value), show: text(field?.show) || "bullet", where: text(field?.where) || "bottom" }))
    .filter((field) => field.label || field.value);
}

/** Draws fields in the look chosen in the CMS. `where` limits them to one place. */
export function FieldsView({ fields, where }: { fields: unknown; where?: "top" | "bottom" }) {
  const list = fieldsOf({ customFields: fields }).filter((field) => !where || field.where === where);
  if (!list.length) return null;
  const of = (show: string) => list.filter((field) => field.show === show);
  return (
    <div className="my-8 space-y-6 text-left text-white">
      {of("bullet").length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {of("bullet").map((field, index) => (
            <li key={index} className="flex gap-3"><span aria-hidden className="text-cyan-300">✓</span><span className="break-words"><b>{field.label}:</b> {field.value}</span></li>
          ))}
        </ul>
      ) : null}
      {of("card").length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {of("card").map((field, index) => (
            <div key={index} className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 p-6">
              <h3 className="text-lg font-bold">{field.label}</h3>
              <p className="mt-2 whitespace-pre-line break-words leading-7 text-slate-300">{field.value}</p>
            </div>
          ))}
        </div>
      ) : null}
      {of("text").map((field, index) => (
        <div key={index}>
          <h3 className="text-xl font-bold">{field.label}</h3>
          <p className="mt-2 whitespace-pre-line break-words leading-8 text-slate-300">{field.value}</p>
        </div>
      ))}
      {of("stat").length ? (
        <dl className="flex flex-wrap gap-10">
          {of("stat").map((field, index) => (
            <div key={index}><dd className="text-3xl font-black text-cyan-300">{field.value}</dd><dt className="text-sm text-slate-400">{field.label}</dt></div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

export function FieldList({ fields }: { fields: unknown }) {
  const list = fieldsOf({ customFields: fields });
  if (!list.length) return null;
  return (
    <dl className="mt-4 space-y-3">
      {list.map((field, index) => (
        <div key={index}>
          <dt className="font-semibold text-cyan-200">{field.label}</dt>
          <dd className="whitespace-pre-line break-words leading-7 text-slate-300">{field.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function itemsOf(props: Props, all: boolean) {
  if (!Array.isArray(props.items)) return [];
  return (props.items as Array<Props | null>).filter((item): item is Props =>
    Boolean(item) && String(item?.status ?? "PUBLISHED").toUpperCase() === "PUBLISHED" && (all || fieldsOf(item as Props).length > 0));
}

/** Shows CMS-added sections, and custom fields of existing sections. */
export function CustomSectionView({ props }: { props: Props }) {
  if (props.visibility === false) return null;
  const added = props.userAdded === true;
  const fields = fieldsOf(props);
  const items = itemsOf(props, added);
  if (!added && !fields.length && !items.length) return null;

  const image = added ? text(props.image) : "";
  const buttons = added
    ? [
        { label: text(props.buttonText), href: safeHref(props.buttonLink) },
        { label: text(props.secondaryButtonText), href: safeHref(props.secondaryButtonLink) },
      ].filter((button) => button.label)
    : [];

  return (
    <section className="relative py-12 text-white md:py-16">
      <div className="mx-auto max-w-7xl px-6">
        {added && text(props.eyebrow) ? <p className="mb-3 text-xs uppercase tracking-[0.28em] text-cyan-300">{text(props.eyebrow)}</p> : null}
        {added && text(props.title) ? <h2 className="text-3xl font-black md:text-4xl">{text(props.title)}</h2> : null}
        <FieldsView fields={props.customFields} where="top" />
        {added && text(props.subtitle) ? <p className="mt-3 text-lg text-cyan-200">{text(props.subtitle)}</p> : null}
        {added && text(props.description) ? <p className="mt-5 max-w-3xl whitespace-pre-line leading-8 text-slate-300">{text(props.description)}</p> : null}
        {image ? <img src={image} alt={text(props.title)} className="mt-8 max-w-full rounded-2xl" /> : null}
        <FieldsView fields={props.customFields} where="bottom" />
        {items.length ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => (
              <article key={index} className="rounded-2xl border border-cyan-500/20 bg-slate-900/60 p-6">
                {text(item.title) || text(item.question) ? <h3 className="text-lg font-bold">{text(item.title) || text(item.question)}</h3> : null}
                {added && (text(item.description) || text(item.answer)) ? <p className="mt-2 whitespace-pre-line leading-7 text-slate-300">{text(item.description) || text(item.answer)}</p> : null}
                <FieldList fields={item.customFields} />
              </article>
            ))}
          </div>
        ) : null}
        {buttons.length ? (
          <div className="mt-8 flex flex-wrap gap-3">
            {buttons.map((button, index) => (
              <Link key={index} href={button.href} className="inline-flex rounded-full border border-cyan-400 px-6 py-3 font-semibold text-cyan-300">{button.label}</Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function CustomContent({ blocks }: { blocks?: Array<{ id: string; props: unknown }> }) {
  return <>{blocks?.map((block) => <CustomSectionView key={block.id} props={(block.props ?? {}) as Props} />)}</>;
}
