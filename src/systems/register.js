import { AttackAction, AttackActionVTable } from "../action/types/attack.js";
import { CaptureAction, CaptureActionVTable } from "../action/types/capture.js";
import { CloakAction, CloakActionVTable } from "../action/types/cloak.js";
import { DeathAction, DeathActionVTable } from "../action/types/death.js";
import { EndTurnAction, EndTurnVTable } from "../action/types/endTurn.js";
import { EntitySpawnAction, EntitySpawnVTable } from "../action/types/entitySpawn.js";
import { ExplodeTileAction, ExplodeTileVTable } from "../action/types/explodeTile.js";
import { ExtractAction, ExtractVTable } from "../action/types/extract.js";
import { HealAction, HealVTable } from "../action/types/heal.js";
import { MineTriggerAction, MineTriggerVTable } from "../action/types/mineTrigger.js";
import { MoveAction, MoveVTable } from "../action/types/move.js";
import { ProduceEntityAction, ProduceVTable } from "../action/types/produceEntity.js";
import { PurchaseEntityAction, PurchaseVTable } from "../action/types/purchaseEntity.js";
import { InterruptAction, InterruptVTable } from "../action/types/interrupt.js";
import { StartTurnAction, StartTurnVTable } from "../action/types/startTurn.js";
import { UncloakAction, UncloakVTable } from "../action/types/uncloak.js";
import { ACTION_TYPE, AUTOTILER_TYPE, TILE_ID, TILE_TYPE } from "../enums.js";
import { ToTransportAction, ToTransportVTable } from "../action/types/toTransport.js";
import { FromTransportAction, FromTransportVTable } from "../action/types/fromTransport.js";
import { Autotiler } from "../../engine/tile/autotiler.js";
import { RepairAction, RepairVTable } from "../action/types/repair.js";

const TILE_TAG = {
    NONE: 0,
    ROAD: 1 << 0,
    RIVER: 1 << 1,
    PATH: 1 << 2,
    CANYON: 1 << 3,
    RAIL: 1 << 4,
    SHORE: 1 << 5,
    SEA: 1 << 6,
    SEA_ELEMENT: 1 << 7,
    BRIDGE_VERTICAL: 1 << 8,
    BRIDGE_HORIZONTAL: 1 << 9
};

const PATH_VALUES = {
    0: TILE_ID.PATH_0 + 8,
    1: TILE_ID.PATH_0 + 13,
    2: TILE_ID.PATH_0 + 12,
    3: TILE_ID.PATH_0 + 3,
    4: TILE_ID.PATH_0 + 14,
    5: TILE_ID.PATH_0 + 0,
    6: TILE_ID.PATH_0 + 9,
    7: TILE_ID.NONE,
    8: TILE_ID.PATH_0 + 11,
    9: TILE_ID.PATH_0 + 10,
    10: TILE_ID.PATH_0 + 2,
    11: TILE_ID.NONE,
    12: TILE_ID.PATH_0 + 1,
    13: TILE_ID.NONE,
    14: TILE_ID.NONE,
    15: TILE_ID.NONE
};

const ROAD_VALUES = {
    0: TILE_ID.ROAD_0 + 0,
    1: TILE_ID.ROAD_0 + 5,
    2: TILE_ID.ROAD_0 + 7,
    3: TILE_ID.ROAD_0 + 11,
    4: TILE_ID.ROAD_0 + 6,
    5: TILE_ID.ROAD_0 + 10,
    6: TILE_ID.ROAD_0 + 2,
    7: TILE_ID.ROAD_0 + 14,
    8: TILE_ID.ROAD_0 + 4,
    9: TILE_ID.ROAD_0 + 1,
    10: TILE_ID.ROAD_0 + 9,
    11: TILE_ID.ROAD_0 + 13,
    12: TILE_ID.ROAD_0 + 8,
    13: TILE_ID.ROAD_0 + 12,
    14: TILE_ID.ROAD_0 + 15,
    15: TILE_ID.ROAD_0 + 3
};

const RIVER_VALUES = {
    0: TILE_ID.RIVER_0 + 10,
    1: TILE_ID.RIVER_0 + 43,
    2: TILE_ID.RIVER_0 + 46,
    3: TILE_ID.RIVER_0 + 6,
    4: TILE_ID.RIVER_0 + 5,
    5: TILE_ID.RIVER_0 + 45,
    6: TILE_ID.RIVER_0 + 1,
    7: TILE_ID.RIVER_0 + 0,

    8: TILE_ID.RIVER_0 + 9,
    9: TILE_ID.RIVER_0 + 29,
    10: TILE_ID.RIVER_0 + 30,
    11: TILE_ID.RIVER_0 + 28,
    12: TILE_ID.RIVER_0 + 27,
    13: TILE_ID.RIVER_0 + 44,
    14: TILE_ID.RIVER_0 + 2,
    15: TILE_ID.RIVER_0 + 8,

    16: TILE_ID.RIVER_0 + 38,
    17: TILE_ID.RIVER_0 + 36,
    18: TILE_ID.RIVER_0 + 4,
    19: TILE_ID.RIVER_0 + 34,
    20: TILE_ID.RIVER_0 + 32,
    21: TILE_ID.RIVER_0 + 41,
    22: TILE_ID.RIVER_0 + 19,
    23: TILE_ID.RIVER_0 + 14,

    24: TILE_ID.RIVER_0 + 17,
    25: TILE_ID.RIVER_0 + 12,
    26: TILE_ID.RIVER_0 + 7,
    27: TILE_ID.RIVER_0 + 37,
    28: TILE_ID.RIVER_0 + 35,
    29: TILE_ID.RIVER_0 + 42,
    30: TILE_ID.RIVER_0 + 22,
    31: TILE_ID.RIVER_0 + 25,

    32: TILE_ID.RIVER_0 + 20,
    33: TILE_ID.RIVER_0 + 23,
    34: TILE_ID.RIVER_0 + 3,
    35: TILE_ID.RIVER_0 + 33,
    36: TILE_ID.RIVER_0 + 31,
    37: TILE_ID.RIVER_0 + 40,
    38: TILE_ID.RIVER_0 + 18,
    39: TILE_ID.RIVER_0 + 13,

    40: TILE_ID.RIVER_0 + 16,
    41: TILE_ID.RIVER_0 + 11,
    42: TILE_ID.RIVER_0 + 39,
    43: TILE_ID.RIVER_0 + 21,
    44: TILE_ID.RIVER_0 + 24,
    45: TILE_ID.RIVER_0 + 15,
    46: TILE_ID.RIVER_0 + 10,
    47: TILE_ID.RIVER_0 + 26
};

const SEA_VALUES = {
    0: TILE_ID.SEA_0 + 10,
    1: TILE_ID.SEA_0 + 43,
    2: TILE_ID.SEA_0 + 46,
    3: TILE_ID.SEA_0 + 6,
    4: TILE_ID.SEA_0 + 5,
    5: TILE_ID.SEA_0 + 45,
    6: TILE_ID.SEA_0 + 1,
    7: TILE_ID.SEA_0 + 0,

    8: TILE_ID.SEA_0 + 9,
    9: TILE_ID.SEA_0 + 29,
    10: TILE_ID.SEA_0 + 30,
    11: TILE_ID.SEA_0 + 28,
    12: TILE_ID.SEA_0 + 27,
    13: TILE_ID.SEA_0 + 44,
    14: TILE_ID.SEA_0 + 2,
    15: TILE_ID.SEA_0 + 8,

    16: TILE_ID.SEA_0 + 38,
    17: TILE_ID.SEA_0 + 36,
    18: TILE_ID.SEA_0 + 4,
    19: TILE_ID.SEA_0 + 34,
    20: TILE_ID.SEA_0 + 32,
    21: TILE_ID.SEA_0 + 41,
    22: TILE_ID.SEA_0 + 19,
    23: TILE_ID.SEA_0 + 14,

    24: TILE_ID.SEA_0 + 17,
    25: TILE_ID.SEA_0 + 12,
    26: TILE_ID.SEA_0 + 7,
    27: TILE_ID.SEA_0 + 37,
    28: TILE_ID.SEA_0 + 35,
    29: TILE_ID.SEA_0 + 42,
    30: TILE_ID.SEA_0 + 22,
    31: TILE_ID.SEA_0 + 25,

    32: TILE_ID.SEA_0 + 20,
    33: TILE_ID.SEA_0 + 23,
    34: TILE_ID.SEA_0 + 3,
    35: TILE_ID.SEA_0 + 33,
    36: TILE_ID.SEA_0 + 31,
    37: TILE_ID.SEA_0 + 40,
    38: TILE_ID.SEA_0 + 18,
    39: TILE_ID.SEA_0 + 13,

    40: TILE_ID.SEA_0 + 16,
    41: TILE_ID.SEA_0 + 11,
    42: TILE_ID.SEA_0 + 39,
    43: TILE_ID.SEA_0 + 21,
    44: TILE_ID.SEA_0 + 24,
    45: TILE_ID.SEA_0 + 15,
    46: TILE_ID.SEA_0 + 10,
    47: TILE_ID.SEA_0 + 26
};

const registerVariantGroup = function(gameContext, beginId, endId) {
    const { tileManager } = gameContext;

    for(let i = beginId; i <= endId; i++) {
        const tileDefinition = tileManager.getDefinition(i);

        for(let j = beginId; j <= endId; j++) {
            tileDefinition.addPermutation(j);
        }
    }
}

export const loadVisualTiles = function(gameContext) {
    const { tileManager } = gameContext;

    tileManager.registerVisual(TILE_ID.GRASS, "tile:plains", "plains_1");
    tileManager.registerVisual(TILE_ID.BOREAL, "tile:boreal", "boreal_1");
    tileManager.registerVisual(TILE_ID.ARCTIC, "tile:arctic", "arctic_1");
    tileManager.registerVisualsAuto(TILE_ID.ROAD_0, "tile:road", "", 16);
    tileManager.registerVisual(TILE_ID.VOLANO, "tile:volcano", "ANIMATION_0");

    //Rivers and sea share the same tile set... stupid, I know.
    tileManager.registerVisualsAuto(TILE_ID.SEA_0, "tile:river", "ANIMATION_", 48);
    tileManager.registerVisualsAuto(TILE_ID.RIVER_0, "tile:river", "ANIMATION_", 48);

    tileManager.registerVisualsAuto(TILE_ID.SHORE_0, "tile:shore", "ANIMATION_", 12);
    tileManager.registerVisualsAuto(TILE_ID.ISLAND_1, "tile:water", "ANIMATION_ISLAND_", 4);
    tileManager.registerVisualsAuto(TILE_ID.SWIRL_1, "tile:water", "ANIMATION_SWIRL_", 4);
    tileManager.registerVisualsAuto(TILE_ID.ROCKS_1, "tile:water", "ANIMATION_ROCKS_", 4);
    tileManager.registerVisual(TILE_ID.OVERLAY_MOVE, "tile:other", "overlay_0");
    tileManager.registerVisual(TILE_ID.OVERLAY_MOVE_ATTACK, "tile:other", "overlay_1");
    tileManager.registerVisual(TILE_ID.OVERLAY_ATTACK_LIGHT, "tile:other", "overlay_2");
    tileManager.registerVisual(TILE_ID.OVERLAY_ATTACK, "tile:other", "overlay_3");
    tileManager.registerVisualsAuto(TILE_ID.PATH_0, "tile:path", "", 16);
    tileManager.registerVisual(TILE_ID.JAMMER, "tile:other", "jammer");
    tileManager.registerVisual(TILE_ID.ORE_LEFT, "tile:ore_deposit", "LEFT");
    tileManager.registerVisual(TILE_ID.ORE_RIGHT, "tile:ore_deposit", "RIGHT");
    tileManager.registerVisual(TILE_ID.ORE_LEFT_USED, "tile:ore_deposit", "LEFT_USED");
    tileManager.registerVisual(TILE_ID.ORE_RIGHT_USED, "tile:ore_deposit", "RIGHT_USED");
    tileManager.registerVisual(TILE_ID.ORE_LEFT_DEPLETED, "tile:ore_deposit", "LEFT_DEPLETED");
    tileManager.registerVisual(TILE_ID.ORE_RIGHT_DEPLETED, "tile:ore_deposit", "RIGHT_DEPLETED");
    tileManager.registerVisualsAuto(TILE_ID.CANYON_0, "tile:canyon", "", 48);
    tileManager.registerVisualsAuto(TILE_ID.RAIL_0, "tile:rail", "", 16);

    tileManager.registerVisual(TILE_ID.MINE_LAND, "tile:other", "mine_0");
    tileManager.registerVisual(TILE_ID.MINE_SEA, "tile:other", "mine_1");
    tileManager.registerVisual(TILE_ID.MARKER_WEAK, "tile:other", "marker_weak");
    tileManager.registerVisual(TILE_ID.MARKER, "tile:other", "marker");
    tileManager.registerVisual(TILE_ID.MARKER_PROTECTED, "tile:other", "marker_protected");
    tileManager.registerVisual(TILE_ID.CASH_BOX, "tile:other", "cash_box");

    tileManager.registerVisual(TILE_ID.JUNGLE_1, "tile:large_tiles", "jungle_1");
    tileManager.registerVisual(TILE_ID.JUNGLE_2, "tile:large_tiles", "jungle_2");
    tileManager.registerVisual(TILE_ID.JUNGLE_3, "tile:large_tiles", "jungle_3");
    tileManager.registerVisual(TILE_ID.JUNGLE_4, "tile:large_tiles", "jungle_4");

    tileManager.registerVisual(TILE_ID.MANGROVE_1, "tile:large_tiles", "mangrove_1");
    tileManager.registerVisual(TILE_ID.MANGROVE_2, "tile:large_tiles", "mangrove_2");
    tileManager.registerVisual(TILE_ID.MANGROVE_3, "tile:large_tiles", "mangrove_3");
    tileManager.registerVisual(TILE_ID.MANGROVE_4, "tile:large_tiles", "mangrove_4");

    tileManager.registerVisuals(TILE_ID.PLAINS_GROUND_1, "tile:plains", [
        "plains_1", "plains_2", "plains_3", "plains_4", "plains_5", "plains_6", "plains_7", "plains_8",
        "shrub_1", "shrub_2", "shrub_3", "shrub_4", "shrub_5",
        "forest_1", "forest_2", "forest_3", "forest_4",
        "mountain_1", "mountain_2", "mountain_3", "mountain_4", "megamountain",
        "hills_1", "hills_2", "hills_3", "hills_4"
    ]);
    
    tileManager.registerVisuals(TILE_ID.BOREAL_GROUND_1, "tile:boreal", [
        "boreal_1", "boreal_2", "boreal_3", "boreal_4", "boreal_5", "boreal_6", "boreal_7", "boreal_8",
        "forest_1", "forest_2", "forest_3", "forest_4",
        "mountain_1", "mountain_2", "mountain_3", "mountain_4", "megamountain",
        "hills_1", "hills_2", "hills_3", "hills_4"
    ]);

    tileManager.registerVisuals(TILE_ID.ARCTIC_GROUND_1, "tile:arctic", [
        "arctic_1", "arctic_2", "arctic_3", "arctic_4", "arctic_5", "arctic_6", "arctic_7", "arctic_8",
        "forest_1", "forest_2", "forest_3", "forest_4",
        "mountain_1", "mountain_2", "mountain_3", "mountain_4", "megamountain",
        "hills_1", "hills_2", "hills_3", "hills_4"
    ]);

    tileManager.registerVisual(TILE_ID.BRIDGE_0, "tile:bridge", "0");
    tileManager.registerVisual(TILE_ID.BRIDGE_1, "tile:bridge", "1");
    tileManager.registerVisual(TILE_ID.BRIDGE_2, "tile:bridge", "2");
    tileManager.registerVisual(TILE_ID.BRIDGE_3, "tile:bridge", "3");
    tileManager.registerVisual(TILE_ID.BRIDGE_4, "tile:bridge", "4");
    tileManager.registerVisual(TILE_ID.BRIDGE_5, "tile:bridge", "5");
    tileManager.registerVisual(TILE_ID.BRIDGE_6, "tile:bridge", "6");
    tileManager.registerVisual(TILE_ID.BRIDGE_7, "tile:bridge", "7");

    tileManager.registerVisual(TILE_ID.HIGH_BRIDGE_0, "tile:bridge", "8");
    tileManager.registerVisual(TILE_ID.HIGH_BRIDGE_1, "tile:bridge", "9");
}

export const loadTiles = function(gameContext) {
    const { tileManager } = gameContext;

    tileManager.createAutotilers(AUTOTILER_TYPE._COUNT);

    tileManager.registerTile(TILE_ID.GRASS, TILE_TYPE.GRASS);
    tileManager.registerTile(TILE_ID.BOREAL, TILE_TYPE.BOREAL);
    tileManager.registerTile(TILE_ID.ARCTIC, TILE_TYPE.ARCTIC);
    tileManager.registerTileGroup(TILE_ID.ROAD_0, TILE_ID.ROAD_15, TILE_TYPE.ROAD, TILE_TAG.ROAD);
    tileManager.registerTile(TILE_ID.VOLANO, TILE_TYPE.VOLCANO);

    tileManager.registerTileGroup(TILE_ID.RIVER_0, TILE_ID.RIVER_47, TILE_TYPE.RIVER, TILE_TAG.RIVER);
    tileManager.registerTileGroup(TILE_ID.SEA_0, TILE_ID.SEA_47, TILE_TYPE.SEA, TILE_TAG.SEA);

    tileManager.registerTileGroup(TILE_ID.SHORE_0, TILE_ID.SHORE_11, TILE_TYPE.SHORE, TILE_TAG.SHORE);
    tileManager.registerTileGroup(TILE_ID.ISLAND_1, TILE_ID.ISLAND_4, TILE_TYPE.ISLAND, TILE_TAG.SEA_ELEMENT);
    tileManager.registerTileGroup(TILE_ID.SWIRL_1, TILE_ID.SWIRL_4, TILE_TYPE.SWIRL, TILE_TAG.SEA_ELEMENT);
    tileManager.registerTileGroup(TILE_ID.ROCKS_1, TILE_ID.ROCKS_4, TILE_TYPE.ROCKS, TILE_TAG.SEA_ELEMENT);
    tileManager.registerTileGroup(TILE_ID.PATH_0, TILE_ID.PATH_15, TILE_TYPE.PATH, TILE_TAG.PATH);
    tileManager.registerTile(TILE_ID.ORE_LEFT, TILE_TYPE.RICH_ORE);
    tileManager.registerTile(TILE_ID.ORE_RIGHT, TILE_TYPE.RICH_ORE);
    tileManager.registerTile(TILE_ID.ORE_LEFT_USED, TILE_TYPE.USED_ORE);
    tileManager.registerTile(TILE_ID.ORE_RIGHT_USED, TILE_TYPE.USED_ORE);
    tileManager.registerTile(TILE_ID.ORE_LEFT_DEPLETED, TILE_TYPE.DEPLETED_ORE);
    tileManager.registerTile(TILE_ID.ORE_RIGHT_DEPLETED, TILE_TYPE.DEPLETED_ORE);
    tileManager.registerTileGroup(TILE_ID.CANYON_0, TILE_ID.CANYON_47, TILE_TYPE.CANYON, TILE_TAG.CANYON);
    tileManager.registerTileGroup(TILE_ID.RAIL_0, TILE_ID.RAIL_15, TILE_TYPE.RAIL, TILE_TAG.RAIL);
    tileManager.registerTileGroup(TILE_ID.PLAINS_GROUND_1, TILE_ID.PLAINS_SHRUB_1, TILE_TYPE.GRASS);
    tileManager.registerTileGroup(TILE_ID.PLAINS_FOREST_1, TILE_ID.PLAINS_FOREST_4, TILE_TYPE.FOREST);
    tileManager.registerTileGroup(TILE_ID.PLAINS_MOUNTAIN_1, TILE_ID.PLAINS_MOUNTAIN_5, TILE_TYPE.MOUNTAIN);
    tileManager.registerTileGroup(TILE_ID.PLAINS_HILLS_1, TILE_ID.PLAINS_HILLS_4, TILE_TYPE.HILL);

    tileManager.registerTile(TILE_ID.BRIDGE_0, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE_VERTICAL);
    tileManager.registerTile(TILE_ID.BRIDGE_1, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE_VERTICAL);
    tileManager.registerTile(TILE_ID.BRIDGE_2, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE_VERTICAL);
    tileManager.registerTile(TILE_ID.BRIDGE_3, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE_VERTICAL);

    tileManager.registerTile(TILE_ID.BRIDGE_4, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE_HORIZONTAL);
    tileManager.registerTile(TILE_ID.BRIDGE_5, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE_HORIZONTAL);
    tileManager.registerTile(TILE_ID.BRIDGE_6, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE_HORIZONTAL);
    tileManager.registerTile(TILE_ID.BRIDGE_7, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE_HORIZONTAL);

    tileManager.registerTile(TILE_ID.HIGH_BRIDGE_0, TILE_TYPE.HIGH_BRIDGE, TILE_TAG.BRIDGE_VERTICAL);
    tileManager.registerTile(TILE_ID.HIGH_BRIDGE_1, TILE_TYPE.HIGH_BRIDGE, TILE_TAG.BRIDGE_HORIZONTAL);

    //AUTOTILERS
    tileManager.registerAutotilerGroup(TILE_ID.ROAD_0, TILE_ID.ROAD_15, AUTOTILER_TYPE.ROAD);
    tileManager.registerAutotilerGroup(TILE_ID.RIVER_0, TILE_ID.RIVER_47, AUTOTILER_TYPE.RIVER);
    tileManager.registerAutotilerGroup(TILE_ID.SEA_0, TILE_ID.SEA_47, AUTOTILER_TYPE.SEA);
    tileManager.registerAutotilerGroup(TILE_ID.PATH_0, TILE_ID.PATH_15, AUTOTILER_TYPE.PATH);
    tileManager.registerAutotilerGroup(TILE_ID.CANYON_0, TILE_ID.CANYON_47, AUTOTILER_TYPE.CANYON);
    tileManager.registerAutotilerGroup(TILE_ID.RAIL_0, TILE_ID.RAIL_15, AUTOTILER_TYPE.RAIL);
    tileManager.registerAutotilerGroup(TILE_ID.BRIDGE_0, TILE_ID.BRIDGE_3, AUTOTILER_TYPE.BRIDGE_VERTICAL);
    tileManager.registerAutotilerGroup(TILE_ID.BRIDGE_4, TILE_ID.BRIDGE_7, AUTOTILER_TYPE.BRIDGE_HORIZONTAL);
    //TODO(neyn): Add boreal tiles!

    tileManager.loadAutotiler(AUTOTILER_TYPE.PATH, Autotiler.TYPE.MIN_4, TILE_TAG.PATH);
    tileManager.loadAutotiler(AUTOTILER_TYPE.ROAD, Autotiler.TYPE.MIN_4, TILE_TAG.ROAD | TILE_TAG.BRIDGE_HORIZONTAL | TILE_TAG.BRIDGE_VERTICAL);
    tileManager.loadAutotiler(AUTOTILER_TYPE.RAIL, Autotiler.TYPE.MIN_4, TILE_TAG.RAIL);
    tileManager.loadAutotiler(AUTOTILER_TYPE.RIVER, Autotiler.TYPE.MIN_8, TILE_TAG.RIVER | TILE_TAG.SHORE | TILE_TAG.SEA_ELEMENT);
    tileManager.loadAutotiler(AUTOTILER_TYPE.SEA, Autotiler.TYPE.MIN_8, TILE_TAG.SEA | TILE_TAG.SHORE | TILE_TAG.SEA_ELEMENT);
    tileManager.loadAutotiler(AUTOTILER_TYPE.CANYON, Autotiler.TYPE.MIN_8, TILE_TAG.CANYON);
    tileManager.loadAutotiler(AUTOTILER_TYPE.BRIDGE_HORIZONTAL, Autotiler.TYPE.MIN_2_HORIZONTAL, TILE_TAG.BRIDGE_HORIZONTAL);
    tileManager.loadAutotiler(AUTOTILER_TYPE.BRIDGE_VERTICAL, Autotiler.TYPE.MIN_2_VERTICAL, TILE_TAG.BRIDGE_VERTICAL);

    tileManager.loadAutotilerValues(AUTOTILER_TYPE.PATH, PATH_VALUES);
    tileManager.loadAutotilerValues(AUTOTILER_TYPE.ROAD, ROAD_VALUES);
    tileManager.loadAutotilerValuesAuto(AUTOTILER_TYPE.RAIL, TILE_ID.RAIL_0);
    tileManager.loadAutotilerValues(AUTOTILER_TYPE.RIVER, RIVER_VALUES);
    tileManager.loadAutotilerValues(AUTOTILER_TYPE.SEA, SEA_VALUES);
    tileManager.loadAutotilerValuesAuto(AUTOTILER_TYPE.CANYON, TILE_ID.CANYON_0);

    tileManager.loadAutotilerValues(AUTOTILER_TYPE.BRIDGE_VERTICAL, {
        0: TILE_ID.BRIDGE_2,
        1: TILE_ID.BRIDGE_0,
        2: TILE_ID.BRIDGE_1,
        3: TILE_ID.BRIDGE_3
    });

    tileManager.loadAutotilerValues(AUTOTILER_TYPE.BRIDGE_HORIZONTAL, {
        0: TILE_ID.BRIDGE_7,
        1: TILE_ID.BRIDGE_4,
        2: TILE_ID.BRIDGE_6,
        3: TILE_ID.BRIDGE_5
    });

    //VARIANTS
    registerVariantGroup(gameContext, TILE_ID.ISLAND_1, TILE_ID.ISLAND_4);
    registerVariantGroup(gameContext, TILE_ID.SWIRL_1, TILE_ID.SWIRL_4);
    registerVariantGroup(gameContext, TILE_ID.ROCKS_1, TILE_ID.ROCKS_4);

    registerVariantGroup(gameContext, TILE_ID.PLAINS_GROUND_1, TILE_ID.PLAINS_GROUND_8);
    registerVariantGroup(gameContext, TILE_ID.PLAINS_SHRUB_1, TILE_ID.PLAINS_SHRUB_5);
    registerVariantGroup(gameContext, TILE_ID.PLAINS_FOREST_1, TILE_ID.PLAINS_FOREST_4);
    registerVariantGroup(gameContext, TILE_ID.PLAINS_MOUNTAIN_1, TILE_ID.PLAINS_MOUNTAIN_5);
    registerVariantGroup(gameContext, TILE_ID.PLAINS_HILLS_1, TILE_ID.PLAINS_HILLS_4);

    registerVariantGroup(gameContext, TILE_ID.BOREAL_GROUND_1, TILE_ID.BOREAL_GROUND_8);
    registerVariantGroup(gameContext, TILE_ID.BOREAL_FOREST_1, TILE_ID.BOREAL_FOREST_4);
    registerVariantGroup(gameContext, TILE_ID.BOREAL_MOUNTAIN_1, TILE_ID.BOREAL_MOUNTAIN_5);
    registerVariantGroup(gameContext, TILE_ID.BOREAL_HILLS_1, TILE_ID.BOREAL_HILLS_4);

    registerVariantGroup(gameContext, TILE_ID.ARCTIC_GROUND_1, TILE_ID.ARCTIC_GROUND_8);
    registerVariantGroup(gameContext, TILE_ID.ARCTIC_FOREST_1, TILE_ID.ARCTIC_FOREST_4);
    registerVariantGroup(gameContext, TILE_ID.ARCTIC_MOUNTAIN_1, TILE_ID.ARCTIC_MOUNTAIN_5);
    registerVariantGroup(gameContext, TILE_ID.ARCTIC_HILLS_1, TILE_ID.ARCTIC_HILLS_4);
}

export const registerActionVTables = function(gameContext) {
    const { world } = gameContext;
    const { actionQueue } = world;

    actionQueue.registerActionVTable(ACTION_TYPE.MINE_TRIGGER, MineTriggerVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.PRODUCE_ENTITY, ProduceVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.PURCHASE_ENTITY, PurchaseVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.EXTRACT, ExtractVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.ENTITY_SPAWN, EntitySpawnVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.START_TURN, StartTurnVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.EXPLODE_TILE, ExplodeTileVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.CAPTURE, CaptureActionVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.MOVE, MoveVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.HEAL, HealVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.ATTACK, AttackActionVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.CLOAK, CloakActionVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.DEATH, DeathActionVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.UNCLOAK, UncloakVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.END_TURN, EndTurnVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.INTERRUPT, InterruptVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.TO_TRANSPORT, ToTransportVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.FROM_TRANSPORT, FromTransportVTable);
    actionQueue.registerActionVTable(ACTION_TYPE.REPAIR, RepairVTable);
}

export const registerClientActions = function(gameContext) {
    const { world } = gameContext;
    const { actionQueue } = world;

    actionQueue.registerAction(ACTION_TYPE.MINE_TRIGGER, new MineTriggerAction());
    actionQueue.registerAction(ACTION_TYPE.PRODUCE_ENTITY, new ProduceEntityAction());
    actionQueue.registerAction(ACTION_TYPE.PURCHASE_ENTITY, new PurchaseEntityAction());
    actionQueue.registerAction(ACTION_TYPE.EXTRACT, new ExtractAction());
    actionQueue.registerAction(ACTION_TYPE.ENTITY_SPAWN, new EntitySpawnAction());
    actionQueue.registerAction(ACTION_TYPE.START_TURN, new StartTurnAction());
    actionQueue.registerAction(ACTION_TYPE.EXPLODE_TILE, new ExplodeTileAction());
    actionQueue.registerAction(ACTION_TYPE.CAPTURE, new CaptureAction());
    actionQueue.registerAction(ACTION_TYPE.MOVE, new MoveAction());
    actionQueue.registerAction(ACTION_TYPE.HEAL, new HealAction());
    actionQueue.registerAction(ACTION_TYPE.ATTACK, new AttackAction());
    actionQueue.registerAction(ACTION_TYPE.CLOAK, new CloakAction());
    actionQueue.registerAction(ACTION_TYPE.DEATH, new DeathAction());
    actionQueue.registerAction(ACTION_TYPE.UNCLOAK, new UncloakAction());
    actionQueue.registerAction(ACTION_TYPE.END_TURN, new EndTurnAction());
    actionQueue.registerAction(ACTION_TYPE.INTERRUPT, new InterruptAction());
    actionQueue.registerAction(ACTION_TYPE.TO_TRANSPORT, new ToTransportAction());
    actionQueue.registerAction(ACTION_TYPE.FROM_TRANSPORT, new FromTransportAction());
    actionQueue.registerAction(ACTION_TYPE.REPAIR, new RepairAction());
}