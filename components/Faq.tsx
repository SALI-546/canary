import { PlusIcon } from "@phosphor-icons/react/ssr";

export function Faq({ items }: { items: string[][] }) {
  return <div className="faq">{items.map(([q, a]) => <details key={q} name="faq"><summary>{q}<PlusIcon size={18} weight="bold" aria-hidden /></summary><p>{a}</p></details>)}</div>;
}
