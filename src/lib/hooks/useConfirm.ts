// src/hooks/useConfirm.ts
import { ConfirmOptions } from "@/src/components/ui/ConfirmDialog";
import { useState } from "react";

export function useConfirm() {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [loading, setLoading] = useState(false);

  function confirm(opts: ConfirmOptions) {
    setOptions(opts);
    setOpen(true);
  }

  function close() {
    if (!loading) {
      setOpen(false);
      setOptions(null);
    }
  }

  return {
    open,
    options,
    loading,
    setLoading,
    confirm,
    close,
  };
}
