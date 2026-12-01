"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AccountForm } from "./account-form";

export function AddAccount({ services, today }: { services: string[]; today: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}><PlusIcon /> Thêm tài khoản</Button>
      {open && <AccountForm services={services} today={today} onClose={() => setOpen(false)} />}
    </>
  );
}
