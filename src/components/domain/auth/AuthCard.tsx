import type { ReactNode } from "react";
import { Card, CardContent,
  //  CardDescription, 
   CardHeader } from "@/components/ui/Card";

export interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({
  title,
  // description,
  children,
  footer,
}: AuthCardProps) {
  return (
    <Card className="w-full max-w-md border-charcoal/20 shadow-sm">
      <CardHeader className="pb-5">
        <h1 className="text-2xl font-bold leading-snug tracking-tight text-near-black">
          {title}
        </h1>
        {/* <CardDescription>{description}</CardDescription> */}
      </CardHeader>
      <CardContent className="space-y-5">
        {children}
        {footer ? (
          <div className="border-t border-charcoal/12 pt-4 text-center text-sm text-muted">
            {footer}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
