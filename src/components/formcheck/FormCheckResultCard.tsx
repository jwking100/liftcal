import { CheckCircle2, ListChecks } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { FormCheckResult } from "./types";

interface FormCheckResultCardProps {
  result: FormCheckResult;
}

export function FormCheckResultCard({ result }: FormCheckResultCardProps) {
  return (
    <div className="space-y-4">
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{result.summary}</p>
        </CardContent>
      </Card>

      {result.cues.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ListChecks className="h-4 w-4 text-primary" />
              Cues to try
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {result.cues.map((cue, index) => (
              <div key={index} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{cue}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {result.observations.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="text-base">Frame-by-frame notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {result.observations.map((observation) => (
              <div key={observation.frame} className="flex items-start gap-3 text-sm">
                <Badge variant="secondary" className="shrink-0">
                  #{observation.frame}
                </Badge>
                <span className="text-muted-foreground">{observation.note}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
