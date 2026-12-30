/**
 * Where the manifest files are in a catalog. On their own, so that code which only reads a
 * published catalog (in a Worker, for example) does not pull in the code that writes them.
 */
export const COMPONENTS_MANIFEST = 'manifests/components.json';
export const DOCS_MANIFEST = 'manifests/docs.json';
export const MANIFEST_DEBUGGER = 'manifests/components.html';
