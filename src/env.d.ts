/// <reference types="vite/client" />
declare module "*.yaml" {
  import type { Unit } from "./types.ts";
  const unit: Unit;
  export default unit;
}
declare module "*.py?raw" {
  const src: string;
  export default src;
}
