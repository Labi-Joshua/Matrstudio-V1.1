"use client";

import { useId, useRef, useState } from "react";
import type { ApiResult } from "../../lib/api";
import { useToast } from "./toast";
import { Button, Thumb } from "./ui";

export const IMAGE_MAX_BYTES = 150 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * Choose, replace or remove an image (path cover, resource thumbnail). The file is checked here for
 * a quick answer (type, 150 KB) and again by the API, which checks the real bytes. `onSet` and
 * `onRemove` talk to the API and resolve to the new image address.
 */
export function ImageUpload({
  label,
  value,
  shape,
  onSet,
  onRemove,
  disabled,
}: {
  label: string;
  value: string | null;
  shape: string;
  onSet: (file: File) => Promise<ApiResult<string | null>>;
  onRemove: () => Promise<ApiResult<string | null>>;
  disabled?: boolean;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState(value);

  const run = async (job: () => Promise<ApiResult<string | null>>, done: string) => {
    setBusy(true);
    setError(null);
    const result = await job();
    setBusy(false);
    if (result.ok) {
      setCurrent(result.data);
      toast({ tone: "success", title: done });
    } else {
      setError(result.fieldErrors?.image ?? result.message);
    }
  };

  const choose = (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    if (!TYPES.includes(file.type)) return setError("Use a PNG, JPEG or WebP image.");
    if (file.size > IMAGE_MAX_BYTES)
      return setError("That image is over 150 KB. Use a smaller one.");
    void run(() => onSet(file), `${label} saved`);
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-[13px] leading-5">{label}</span>
      <Thumb src={current} className={shape} />
      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-label={`Choose ${label.toLowerCase()}`}
        aria-describedby={hintId}
        onChange={(e) => choose(e.target.files?.[0])}
      />
      <div className="flex gap-2">
        <Button busy={busy} disabled={disabled} onClick={() => input.current?.click()}>
          {current ? "Replace image" : "Upload image"}
        </Button>
        {current ? (
          <Button
            disabled={disabled || busy}
            onClick={() => void run(onRemove, `${label} removed`)}
          >
            Remove
          </Button>
        ) : null}
      </div>
      <p
        id={hintId}
        className={`text-[12px] leading-4 ${error ? "text-error-text" : "text-text-tertiary"}`}
        role={error ? "alert" : undefined}
      >
        {error ?? "PNG, JPEG or WebP, up to 150 KB."}
      </p>
    </div>
  );
}
