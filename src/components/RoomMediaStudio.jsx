import React, { useState } from "react";
import { CURATED_MEDIA_LIBRARY } from "../media";
import { isSafeMediaSource } from "../hotelEngine";
import { Photo } from "../ui";
import { useI18n } from "../i18n";

function compressImageToDataUrl(file, maxWidth = 1100, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("File read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / (img.width || maxWidth));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export function RoomMediaStudio({
  photos = [],
  captions = [],
  onChange,
  title,
  maxPhotos = 8,
  singleMode = false,
}) {
  const { lang, t } = useI18n();
  const [curatedPick, setCuratedPick] = useState(CURATED_MEDIA_LIBRARY[0].id);
  const [customUrl, setCustomUrl] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const safePhotos = photos.length > 0 ? photos : ["salon"];
  const safeCaptions = safePhotos.map((_, idx) => captions[idx] || "");

  function commit(nextPhotos, nextCaptions) {
    setError("");
    onChange(nextPhotos.slice(0, maxPhotos), nextCaptions.slice(0, maxPhotos));
  }

  function addMedia(source, captionText) {
    if (!isSafeMediaSource(source)) {
      setError(t("mediaInvalidUrl"));
      return;
    }
    if (singleMode) {
      commit([source], [captionText || "Hero photograph"]);
      return;
    }
    if (safePhotos.length >= maxPhotos) return;
    commit([...safePhotos, source], [...safeCaptions, captionText || ""]);
  }

  function handleAddCurated() {
    const item = CURATED_MEDIA_LIBRARY.find((m) => m.id === curatedPick);
    addMedia(
      curatedPick,
      item ? (lang === "ar" ? item.labelAr : item.labelEn) : "Architectural view",
    );
  }

  function handleAddUrl() {
    const trimmed = customUrl.trim();
    if (!trimmed || !trimmed.startsWith("https://") || !isSafeMediaSource(trimmed)) {
      setError(t("mediaInvalidUrl"));
      return;
    }
    addMedia(trimmed, lang === "ar" ? "صورة الغرفة" : "Suite photograph");
    setCustomUrl("");
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      if (!isSafeMediaSource(dataUrl)) {
        setError(t("mediaUploadError"));
        return;
      }
      addMedia(dataUrl, file.name.replace(/\.[^.]+$/, "").slice(0, 60));
    } catch {
      setError(t("mediaUploadError"));
    } finally {
      setUploading(false);
    }
  }

  function movePhoto(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= safePhotos.length) return;
    const nextP = [...safePhotos];
    const nextC = [...safeCaptions];
    [nextP[index], nextP[target]] = [nextP[target], nextP[index]];
    [nextC[index], nextC[target]] = [nextC[target], nextC[index]];
    commit(nextP, nextC);
  }

  function setCover(index) {
    if (index <= 0 || index >= safePhotos.length) return;
    const nextP = [
      safePhotos[index],
      ...safePhotos.filter((_, idx) => idx !== index),
    ];
    const nextC = [
      safeCaptions[index],
      ...safeCaptions.filter((_, idx) => idx !== index),
    ];
    commit(nextP, nextC);
  }

  function updateCaption(index, value) {
    const nextC = [...safeCaptions];
    nextC[index] = value;
    commit(safePhotos, nextC);
  }

  function removePhoto(index) {
    if (safePhotos.length <= 1) return;
    commit(
      safePhotos.filter((_, idx) => idx !== index),
      safeCaptions.filter((_, idx) => idx !== index),
    );
  }

  return (
    <div className="hb-media-studio" data-testid="room-media-studio">
      <div className="hb-media-studio-head">
        <span className="label">{title || t("mediaStudioTitle")}</span>
        <span className="hb-room-photo-count">
          {t("mediaPhotosCount", { count: safePhotos.length })} / {maxPhotos}
        </span>
      </div>

      <div className="hb-media-gallery-grid">
        {safePhotos.map((srcId, idx) => (
          <div
            key={`${idx}-${srcId.slice(0, 24)}`}
            className={`hb-media-tile ${idx === 0 ? "is-cover" : ""}`}
          >
            <div className="hb-media-thumb">
              <Photo id={srcId} alt={safeCaptions[idx] || "Room media"} />
              {idx === 0 && (
                <span className="hb-media-cover-tag">{t("mediaCoverTag")}</span>
              )}
            </div>
            {!singleMode && (
              <div className="hb-media-tile-body">
                <input
                  value={safeCaptions[idx] || ""}
                  maxLength={120}
                  placeholder={t("mediaCaptionPlaceholder")}
                  onChange={(e) => updateCaption(idx, e.target.value)}
                />
                <div className="hb-media-tile-actions">
                  <div>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePhoto(idx, -1)}
                      aria-label="Move left"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={idx === safePhotos.length - 1}
                      onClick={() => movePhoto(idx, 1)}
                      aria-label="Move right"
                    >
                      →
                    </button>
                  </div>
                  {idx > 0 && (
                    <button type="button" onClick={() => setCover(idx)}>
                      {t("mediaSetCover")}
                    </button>
                  )}
                  {safePhotos.length > 1 && (
                    <button
                      type="button"
                      className="hb-danger-btn"
                      onClick={() => removePhoto(idx)}
                    >
                      {t("mediaRemoveBtn")}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {(singleMode || safePhotos.length < maxPhotos) && (
        <div className="hb-media-adder">
          <select
            value={curatedPick}
            onChange={(e) => setCuratedPick(e.target.value)}
            aria-label={t("mediaAddCurated")}
          >
            {CURATED_MEDIA_LIBRARY.map((item) => (
              <option key={item.id} value={item.id}>
                {lang === "ar" ? item.labelAr : item.labelEn}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="label action"
            style={{ marginTop: 0, minHeight: 36, padding: "6px 14px" }}
            onClick={handleAddCurated}
          >
            + {t("mediaAddCurated")}
          </button>

          <input
            type="url"
            dir="ltr"
            value={customUrl}
            placeholder={t("mediaPasteUrlPlaceholder")}
            onChange={(e) => setCustomUrl(e.target.value)}
          />
          <button
            type="button"
            className="label action"
            style={{ marginTop: 0, minHeight: 36, padding: "6px 14px" }}
            onClick={handleAddUrl}
          >
            {t("mediaAddUrlBtn")}
          </button>

          <label className="hb-upload-label">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={handleFileUpload}
              disabled={uploading}
            />
            {uploading ? "…" : `↑ ${t("mediaUploadBtn")}`}
          </label>
        </div>
      )}

      {error && (
        <p className="hb-notice" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
