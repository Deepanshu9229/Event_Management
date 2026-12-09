'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ImageUploadProps = {
  value: string;
  onUploaded: (url: string) => void;
  label?: string;
  id?: string;
};

export function ImageUpload({
  value,
  onUploaded,
  label = 'Image',
  id = 'image-upload',
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !preset) {
      setError('Cloudinary upload is not configured in environment variables.');
      return;
    }

    setError('');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', preset);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        setError('Image upload failed. Please try another file.');
        return;
      }

      const json = (await res.json()) as { secure_url?: string };
      if (!json.secure_url || !json.secure_url.startsWith(`https://res.cloudinary.com/${cloudName}/`)) {
        setError('Unexpected response from Cloudinary.');
        return;
      }

      onUploaded(json.secure_url);
    } catch {
      setError('Network error while uploading image.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="file"
        accept="image/*"
        disabled={uploading}
        onChange={handleFileChange}
        className="cursor-pointer"
      />
      {uploading && <p className="text-xs text-muted-foreground">Uploading image...</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
      {value && (
        <div className="flex items-center gap-3 pt-1">
          <div className="relative h-14 w-14 overflow-hidden rounded-md border bg-muted">
            <Image src={value} alt={label} fill sizes="56px" className="object-cover" />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onUploaded('')}
            disabled={uploading}
          >
            Remove
          </Button>
        </div>
      )}
    </div>
  );
}
