"use client";

import { useRef, useState } from "react";
import { Avatar } from "./Avatar";
import { ImageCropModal } from "./ImageCropModal";

export function EditableAvatar({
  initials,
  avatarUrl,
  size = "md",
  editable,
  onUpload,
}: {
  initials: string;
  avatarUrl: string | null;
  size?: "md" | "lg";
  editable: boolean;
  onUpload: (blob: Blob) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => setCropSrc(reader.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <>
      <div className="group relative shrink-0">
        <Avatar initials={initials} src={avatarUrl} size={size} />
        {editable && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            aria-label="Upload image"
            title="Upload image"
            className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/0 text-center text-[10px] font-semibold leading-tight text-transparent opacity-0 transition-all group-hover:bg-ink/50 group-hover:text-paper group-hover:opacity-100 focus-visible:bg-ink/50 focus-visible:text-paper focus-visible:opacity-100"
          >
            Upload
            <br />
            image
          </button>
        )}
      </div>
      {editable && (
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
      )}
      {cropSrc && (
        <ImageCropModal
          src={cropSrc}
          saving={saving}
          error={error}
          onCancel={() => {
            setCropSrc(null);
            setError(null);
          }}
          onConfirm={async (blob) => {
            setSaving(true);
            setError(null);
            try {
              await onUpload(blob);
              setCropSrc(null);
            } catch {
              setError("Could not save the photo. Try again.");
            } finally {
              setSaving(false);
            }
          }}
        />
      )}
    </>
  );
}
