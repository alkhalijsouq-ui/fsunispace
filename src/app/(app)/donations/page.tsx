"use client";

import { useState, useEffect } from "react";
import { Heart, Info, ShieldCheck, Server } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DonationItem {
  id: string;
  amount: number;
  currency: string;
  is_anonymous: boolean;
  created_at: string;
}

export default function DonationsPage() {
  const [donations, setDonations] = useState<DonationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("donations")
      .select("id, amount, currency, is_anonymous, created_at")
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        setDonations((data as DonationItem[]) ?? []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Heart className="h-6 w-6 text-secondary" />
          Voluntary Donations &amp; Transparency
        </h1>
        <p className="text-sm text-foreground-secondary mt-1">
          FS-ESPACE is 100% free for all Faculté des Sciences de Meknès students.
          Donations are completely voluntary and never unlock features or academic
          resources.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Server className="h-4 w-4 text-primary" />
              What Donations Support
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-foreground-secondary space-y-2">
            <p>• Database, authentication, and file storage hosting (Supabase).</p>
            <p>• Web application hosting and bandwidth (Vercel).</p>
            <p>• Domain name and academic resource storage capacity.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-success" />
              Our Free-Access Guarantee
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-foreground-secondary space-y-2">
            <p>• No premium accounts or paywalls.</p>
            <p>• Every Cours, TD, TP, and Exam is free for all students.</p>
            <p>• Anonymous donations are supported.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Online Donation Checkout</CardTitle>
          <CardDescription>
            Transparent status of payment provider integration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="p-4 rounded-xl bg-surface-muted border border-border flex items-start gap-3 text-sm">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Payment Provider Not Configured</p>
              <p className="text-foreground-secondary mt-1">
                Online donation checkout (e.g. CMI / Moroccan bank card / Stripe) is
                currently not configured. Contact the platform maintainers via Support
                if you would like to contribute.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Contributions</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-24 rounded-xl bg-surface-muted animate-pulse" />
          ) : donations.length === 0 ? (
            <p className="text-sm text-foreground-secondary">
              No completed donations recorded yet.
            </p>
          ) : (
            <div className="space-y-2">
              {donations.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-border text-sm"
                >
                  <span>{d.is_anonymous ? "Anonymous Student" : "Supporter"}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {d.amount} {d.currency}
                    </Badge>
                    <span className="text-xs text-foreground-secondary">
                      {new Date(d.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
