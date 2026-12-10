import { Dashboard } from "@/components/Dashboard";
import ledger from "@/data/ledger.json";
import proof from "@/data/proof.json";

export const metadata = { title: "Overview" };

export default function Page() {
  return <Dashboard recorded={ledger.verdicts} sampled={proof.sampled} />;
}
