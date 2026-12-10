/// <reference types="vite/client" />
declare module "*.yaml" {
  import type { Unit } from "./types.ts";
  const unit: Unit;
  export default unit;
}
declare module "virtual:unit-manifest" {
  export interface ExerciseMeta {
    id: string;
    title: string;
  }
  export interface UnitMeta {
    id: string;
    number: string;
    title: string;
    short: string;
    exercises: ExerciseMeta[];
  }
  const manifest: UnitMeta[];
  export default manifest;
}
declare module "*.py?raw" {
  const src: string;
  export default src;
}
