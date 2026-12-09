import { FloodFill } from "../engine/pathfinders/floodFill.js";
import { LAYER_TYPE, TEAM_STAT } from "./enums.js";

export const VICTORY_BONUS = 5000;
export const SCORE_BONUS = new Int16Array(TEAM_STAT._COUNT);

SCORE_BONUS[TEAM_STAT.UNITS_BUILT] = 500;
SCORE_BONUS[TEAM_STAT.UNITS_KILLED] = 1000;
SCORE_BONUS[TEAM_STAT.UNITS_LOST] = -100;
SCORE_BONUS[TEAM_STAT.STRUCTURES_CAPTURED] = 2500;
SCORE_BONUS[TEAM_STAT.STRUCTURES_LOST] = -1000;
SCORE_BONUS[TEAM_STAT.RESOURCES_COLLECTED] = 1;

export const MAX_TEAMS = 8;
export const MAX_UNITS = 1000;
export const MAX_BUILDINGS = 100;

export const BUILDING_MAX_TRAITS = 4;

export const UNIT_MAX_TRAITS = 4;
export const UNIT_MAX_ACTIONS_PER_TURN = 1;
export const UNIT_MAX_MOVES_PER_TURN = 1;
export const UNIT_MAX_MORALE_DELTA = 3;
export const UNIT_MIN_MORALE_DELTA = -3;
export const UNIT_DEATH_FADE_RATE = 1;
export const UNIT_CLOAK_FADE_RATE = 2.5;
export const UNIT_UNCLOAK_FADE_RATE = 2.5;
export const UNIT_MIN_JAMMER_RANGE = 1;
export const UNIT_MAX_JAMMER_RANGE = 4;
export const UNIT_MIN_MOVE_COST = 1;
export const UNIT_MAX_MOVE_COST = 99;

export const JAMMER_MAX_USED_TILES = 1 + 2 * UNIT_MAX_JAMMER_RANGE * (UNIT_MAX_JAMMER_RANGE + 1);
export const JAMMER_TILES_NO_NEIGHBORS = [];
export const JAMMER_TILES_WITH_NEIGHBORS = [];

for(let i = 0; i <= UNIT_MAX_JAMMER_RANGE; i++) {
    JAMMER_TILES_NO_NEIGHBORS[i] = FloodFill.precomputeOffsets(i, 2);
    JAMMER_TILES_WITH_NEIGHBORS[i] = FloodFill.precomputeOffsets(i, 0);
}

export const getFormLayer = function(shape_index) {
    switch(shape_index) {
        case 0: return LAYER_TYPE.BASE_FORM;
        case 1: return LAYER_TYPE.DECO_FORM;
        case 2: return LAYER_TYPE.TOP_FORM;
        default: return LAYER_TYPE.BASE_FORM;
    }
}