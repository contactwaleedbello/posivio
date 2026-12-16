import Browse from "../components/Browse";
import { loadOpportunities } from "../lib/data";

export default function HomePage() {
  const opportunities = loadOpportunities();
  return <Browse opportunities={opportunities} />;
}
