import { CopilotKitProvider } from "@/components/providers/CopilotKitProvider";

export default function CanvasLayout({ children }: { children: React.ReactNode }) {
  return <CopilotKitProvider>{children}</CopilotKitProvider>;
}
