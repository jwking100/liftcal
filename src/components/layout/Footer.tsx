import { ReportIssueDialog } from "@/components/ReportIssueDialog";
import { useWeightUnit } from "@/contexts/WeightUnitContext";

export function Footer() {
  const { unit } = useWeightUnit();
  return (
    <footer className="mt-auto border-t border-border/60 py-4">
      <div className="container flex items-center justify-between text-sm text-muted-foreground">
        <span>Lift Calc — weights in {unit}</span>
        <ReportIssueDialog />
      </div>
    </footer>
  );
}
