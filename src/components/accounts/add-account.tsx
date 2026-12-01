"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { CustomerSuggestion } from "@/lib/types";
import { AccountForm } from "./account-form";

export function AddAccount({ services, customers = [], today }: {
  services: string[]; customers?: CustomerSuggestion[]; today: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}><PlusIcon /> Thêm tài khoản</Button>
      {open && <AccountForm services={services} customers={customers} today={today} onClose={() => setOpen(false)} />}
    </>
  );
}
