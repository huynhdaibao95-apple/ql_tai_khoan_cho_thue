"use client";

import { UploadIcon } from "lucide-react";
import { useState } from "react";
import { importAccountsAction } from "@/app/actions";
import { control, Field, selectControl } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/lib/use-action";

const SAMPLE_CSV = `STT,Tài khoản,Ngày đăng ký,Ghi chú
1,example@gmail.com,01/12/2025,Khách quen`;

export function ImportCsvDialog({ services }: { services: string[] }) {
  const [open, setOpen] = useState(false);
  const [csv, setCsv] = useState("");
  const [defaultService, setDefaultService] = useState("Chưa phân loại");
  const [months, setMonths] = useState("12");
  const { pending, run } = useAction();

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsv(await file.text());
  };

  return (
    <>
      <Button variant="outline" size="lg" className="rounded-xl" onClick={() => setOpen(true)}>
        <UploadIcon className="size-4" /> Nhập CSV
      </Button>
      {open && (
        <Dialog open onOpenChange={(v) => !v && !pending && setOpen(false)}>
          <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-xl [&>button]:top-3.5 [&>button]:right-4 [&>button]:text-white [&>button]:hover:bg-white/15">
            <div className="border-b border-primary/20 bg-primary px-6 py-4 pr-12 text-primary-foreground">
              <DialogTitle className="text-lg font-bold">Nhập tài khoản từ CSV</DialogTitle>
              <DialogDescription className="text-xs text-primary-foreground/80">
                Hỗ trợ cột STT, Tài khoản, Ngày đăng ký, Ghi chú (tự nhận diện Capcut, ChatGPT, MS365).
              </DialogDescription>
            </div>
            <form
              id="import-csv-form"
              className="grid flex-1 gap-4 overflow-y-auto p-6"
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  () => importAccountsAction(csv, defaultService, Number(months) || 12),
                  "Đã nhập dữ liệu",
                  () => {
                    setCsv("");
                    setOpen(false);
                  },
                );
              }}
            >
              <Field label="Chọn file .csv (tuỳ chọn)">
                <Input type="file" accept=".csv,text/csv" className={control} onChange={onFile} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Dịch vụ mặc định">
                  <NativeSelect className={selectControl} value={defaultService} onChange={(e) => setDefaultService(e.target.value)}>
                    <NativeSelectOption value="Chưa phân loại">Chưa phân loại</NativeSelectOption>
                    {services.map((s) => (
                      <NativeSelectOption key={s} value={s}>{s}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="Thời hạn mặc định (nếu thiếu ngày hết hạn)">
                  <NativeSelect className={selectControl} value={months} onChange={(e) => setMonths(e.target.value)}>
                    {[1, 3, 6, 12, 24].map((m) => (
                      <NativeSelectOption key={m} value={String(m)}>{m} tháng</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
              </div>
              <Field label="Nội dung CSV *">
                <Textarea
                  rows={6}
                  required
                  className="bg-card font-mono text-xs"
                  placeholder={SAMPLE_CSV}
                  value={csv}
                  onChange={(e) => setCsv(e.target.value)}
                />
              </Field>
            </form>
            <div className="flex justify-end gap-2 border-t bg-muted/40 px-6 py-3.5">
              <Button type="button" variant="outline" size="lg" className="rounded-xl" onClick={() => setOpen(false)} disabled={pending}>
                Huỷ
              </Button>
              <Button type="submit" form="import-csv-form" size="lg" className="rounded-xl" disabled={pending || !csv.trim()}>
                {pending ? "Đang nhập..." : "Nhập dữ liệu"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
