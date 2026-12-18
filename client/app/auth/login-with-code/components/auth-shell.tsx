"use client";

import Link from "next/link";
import { Bird } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Props {
  title: string;
  description: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthShell({
  title,
  description,
  subtitle,
  children,
  footer,
}: Props) {
  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-background">
      <div className="w-full max-w-[400px]">
        {/* Logo + brand */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 shadow-md shadow-amber-400/20">
              <Bird className="h-5 w-5 text-[#070B14]" />
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">
              Agro<span className="text-accent">Sense</span>
            </span>
          </Link>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>
          )}
        </div>

        {/* Card */}
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-xl font-bold">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>

          <CardContent>{children}</CardContent>

          {footer && (
            <CardFooter className="flex flex-col gap-3 border-t border-border/50 pt-6">
              {footer}
            </CardFooter>
          )}
        </Card>
      </div>
    </div>
  );
}