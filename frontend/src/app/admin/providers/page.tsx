import { PageHeader } from "@/components/ui";
import { ProviderActions } from "@/components/admin-moderation/ModerationActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Providers" };

export default function ProvidersPage() {
  return <div><PageHeader eyebrow="🔌 Providers" title="Airlines & hotels" description="Pick an airline or hotel to take it out of search and booking, or bring it back." /><ProviderActions /></div>;
}
