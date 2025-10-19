import { CopilotKitProvider } from "@/components/providers/CopilotKitProvider";

export default function CompetitorsLayout({ children }: { children: React.ReactNode }) {
  return <CopilotKitProvider>{children}</CopilotKitProvider>;
}
