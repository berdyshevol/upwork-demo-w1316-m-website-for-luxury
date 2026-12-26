import { cn } from "@/lib/utils";

/** One row of a sum, inside a <dl>. */
export const Sum = ({ label, children, testId, last }: { label: string; children: string; testId?: string; last?: boolean }) => (
  <div className={cn("flex items-baseline justify-between", last ? "pt-2 text-2xl font-medium" : "text-soft")}><dt>{label}</dt><dd data-testid={testId}>{children}</dd></div>
);
