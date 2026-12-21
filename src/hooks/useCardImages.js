import { useEffect, useMemo, useState } from "react";
import { listAssets, fetchAssetUrl } from "../api/assetApi";

// The pictures a report card can show, as { logo, crest, signature, stamp, img1, img2 ... } -> usable URLs.
// School pictures (logo ...) come from /assets; img1, img2 ... are the pictures of the given template.
export default function useCardImages(template) {
  const [assets, setAssets] = useState(null);
  const [urls, setUrls] = useState({});

  useEffect(() => {
    let alive = true;
    listAssets().then((a) => alive && setAssets(a)).catch(() => alive && setAssets([]));
    return () => { alive = false; };
  }, []);

  // which asset id feeds which image name
  const wanted = useMemo(() => {
    const map = {};
    for (const a of assets || []) if (!a.templateId && a.kind !== "other") map[a.kind] = a.id;
    for (const im of template?.images || []) map[im.ref] = im.assetId;
    return map;
  }, [assets, template]);

  const wantedKey = JSON.stringify(wanted);
  useEffect(() => {
    let alive = true;
    const created = [];
    (async () => {
      const next = {};
      for (const [name, id] of Object.entries(JSON.parse(wantedKey))) {
        try {
          const url = await fetchAssetUrl(id);
          created.push(url);
          next[name] = url;
        } catch { /* a missing picture just prints blank */ }
      }
      if (alive) setUrls(next);
    })();
    return () => { alive = false; created.forEach((u) => URL.revokeObjectURL(u)); };
  }, [wantedKey]);

  return urls;
}
