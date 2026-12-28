// Public assets must resolve under the configured hosting prefix, not at the domain root.
export const assetUrl=path=>(import.meta.env?.BASE_URL??'./')+path.replace(/^\/+/, '');
