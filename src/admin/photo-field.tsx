"use client";

import Image from "next/image";
import { Film, ImagePlus, Star, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { isProductVideo, maxPhotoBatchBytes, maxPhotoBytes, maxProductMedia, photoAccept } from "@/domain/product-photos";

export type AdminPhoto = { src: string; file?: File };

export function PhotoField({ label, photos, onChange, pending, single = false }: {
  label: string;
  photos: AdminPhoto[];
  onChange: (photos: AdminPhoto[]) => void;
  pending: boolean;
  single?: boolean;
}) {
  const hintId = useId();
  const input = useRef<HTMLInputElement>(null);
  const previews = useRef(new Set<string>());
  const [error, setError] = useState("");
  const main = photos.find(({ src }) => !isProductVideo(src));

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function addFiles(selected: File[]) {
    if (!selected.length) return;
    if (single && selected.length > 1) {
      setError("Choisissez une seule image pour la catégorie.");
      return;
    }
    if (!single && photos.length + selected.length > maxProductMedia) {
      setError("Ajoutez huit médias au maximum.");
      return;
    }
    if (selected.some((file) => file.type && !photoAccept.split(",").includes(file.type))) {
      setError("Choisissez des fichiers JPEG, PNG ou WebP.");
      return;
    }
    if (selected.some((file) => !file.size || file.size > maxPhotoBytes)) {
      setError("Chaque photo doit faire au maximum 3 Mo.");
      return;
    }
    const pendingSize = photos.reduce((total, photo) => total + (photo.file?.size ?? 0), 0);
    if (!single && selected.reduce((total, file) => total + file.size, pendingSize) > maxPhotoBatchBytes) {
      setError("Les nouvelles photos doivent faire au maximum 8 Mo au total.");
      return;
    }
    const added = selected.map((file) => {
      const src = URL.createObjectURL(file);
      previews.current.add(src);
      return { src, file };
    });
    if (single) {
      photos.forEach(({ src }) => { if (previews.current.delete(src)) URL.revokeObjectURL(src); });
    }
    onChange(single ? added : [...photos, ...added]);
    setError("");
  }

  function remove(photo: AdminPhoto) {
    if (previews.current.delete(photo.src)) URL.revokeObjectURL(photo.src);
    onChange(photos.filter((item) => item !== photo));
    setError("");
  }

  return <fieldset className="admin-field-wide admin-photos" disabled={pending}>
    <legend>{label}</legend>
    <p id={hintId}>{single ? "JPEG, PNG ou WebP. 3 Mo maximum." : "JPEG, PNG ou WebP. Jusqu’à 8 photos, 3 Mo par photo et 8 Mo par enregistrement."}</p>
    <input ref={input} className="sr-only" type="file" multiple={!single} accept={photoAccept}
      aria-label={single ? "Choisir une image" : "Choisir des photos"} tabIndex={-1} onChange={(event) => {
        addFiles(Array.from(event.currentTarget.files ?? []));
        event.currentTarget.value = "";
      }} />
    <button className="photo-add" type="button" aria-describedby={hintId}
      disabled={!single && photos.length >= maxProductMedia} onClick={() => input.current?.click()}>
      <ImagePlus aria-hidden="true" size={20} />
      {single ? (photos.length ? "Remplacer l’image" : "Importer une image") : "Ajouter des photos"}
    </button>
    {error && <p className="form-error" role="alert">{error}</p>}
    {photos.length > 0 && <ul className="photo-grid">
      {photos.map((photo, index) => {
        const video = isProductVideo(photo.src);
        const name = photo.file?.name ?? (video ? `Vidéo ${index + 1}` : `Photo ${index + 1}`);
        return <li className="photo-card" key={photo.src}>
          <div className="photo-thumbnail">
            {video ? <Film aria-label={name} size={26} /> :
              <Image src={photo.src} alt={name} fill unoptimized sizes="160px" />}
            {!single && photo === main && <span className="photo-primary"><Star aria-hidden="true" size={12} /> Principale</span>}
          </div>
          {!single && <div className="photo-controls">
            {!video && photo !== main &&
              <button type="button" onClick={() => onChange([photo, ...photos.filter((item) => item !== photo)])}>
                Choisir comme principale
              </button>}
            <button type="button" aria-label={`Retirer ${name}`} onClick={() => remove(photo)}>
              <X aria-hidden="true" size={15} />
            </button>
          </div>}
        </li>;
      })}
    </ul>}
  </fieldset>;
}
