// Resolve public media URLs against the document, never against a generated CSS
// or JS file (which lives in assets/). A relative Vite base keeps project Pages
// subdirectories portable without hardcoding the owner's repository name.
export function resolveAssetUrl(path, pageUrl, base = './') {
  const relative = path.replace(/^\/+/, '');
  return new URL(relative, new URL(base, pageUrl)).href;
}
export function assetUrl(path) {
  const base = import.meta.env?.BASE_URL ?? './';
  return resolveAssetUrl(path, document.baseURI, base);
}
