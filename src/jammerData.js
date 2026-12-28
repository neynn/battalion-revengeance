import { FloodFill } from "../engine/pathfinders/floodFill.js";
import { UNIT_MAX_JAMMER_RANGE } from "./constants.js";

export const DEFAULT_MINE_JAMMER_SEARCH_RANGE = 0;
export const DEFAULT_ENTITY_JAMMER_SEARCH_RANGE = 0;
export const JAMMER_MAX_USED_TILES = 1 + 2 * UNIT_MAX_JAMMER_RANGE * (UNIT_MAX_JAMMER_RANGE + 1);
export const JAMMER_TILES_NO_NEIGHBORS = [];
export const JAMMER_TILES_WITH_NEIGHBORS = [];

for(let i = 0; i <= UNIT_MAX_JAMMER_RANGE; i++) {
    JAMMER_TILES_NO_NEIGHBORS[i] = FloodFill.precomputeOffsets(i, 2);
    JAMMER_TILES_WITH_NEIGHBORS[i] = FloodFill.precomputeOffsets(i, 0);
}