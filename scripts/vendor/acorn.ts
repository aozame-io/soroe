/**
 * Entry of vendor/acorn.js (scripts/vendor.ts): acorn, which reads what a module imports, exports
 * and declares, to tell which stories a change concerns (src/server/project/moduleNames.ts).
 */
export { parse } from 'acorn';
export type {
  AnyNode,
  ExportAllDeclaration,
  ExportNamedDeclaration,
  ImportDeclaration,
  Pattern,
} from 'acorn';
