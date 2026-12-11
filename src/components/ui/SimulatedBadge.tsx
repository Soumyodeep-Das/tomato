import { Info } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

/**
 * Explicit academic/simulated payment label required on every payment UI.
 */
export function SimulatedBadge({
  label = "Simulated Record",
}: {
  label?: string;
}) {
  return (
    <Badge variant="warning" className="font-mono text-[11px]">
      <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
