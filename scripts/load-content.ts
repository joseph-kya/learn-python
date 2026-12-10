// Reads every content/*.yaml file into typed units (in unit order).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { normalizeUnit } from "../src/content-schema.ts";
import type { Unit } from "../src/types.ts";

export const UNIT_ORDER = ["u1", "u2", "u3", "u4", "u5a", "u5b", "u5c", "u6", "u7", "u8", "u9"];

export function loadUnits(dir = "content"): Unit[] {
  const units = readdirSync(dir)
    .filter((f) => f.endsWith(".yaml"))
    .map((f) => normalizeUnit(parse(readFileSync(join(dir, f), "utf8")), f));
  return units.sort((a, b) => UNIT_ORDER.indexOf(a.id) - UNIT_ORDER.indexOf(b.id));
}
