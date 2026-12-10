import { Compare } from "@/components/Compare";
import { ADDRESS } from "@/lib/types";

export const metadata = { title: "Compare tokens", description: "Put Solana tokens side by side and see which one you could sell." };
const EXAMPLE = ["9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump", "78P8rzCF4zJmEXVzLn6HT3Ph831CM7qmhsFFpf8c93aJ"];

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string | string[] }> }) {
  const { a } = await searchParams;
  const asked = [...new Set((typeof a === "string" ? a : "").split(",").filter((x) => ADDRESS.test(x)))].slice(0, 3);
  return <Compare start={asked.length ? asked : EXAMPLE} example={!asked.length} />;
}
