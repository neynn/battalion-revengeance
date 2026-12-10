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
import { ACTION_TYPE, TILE_SHAPE, TILE_TAG, TILE_TYPE } from "../enums.js";
import { ToTransportAction, ToTransportVTable } from "../action/types/toTransport.js";
import { FromTransportAction, FromTransportVTable } from "../action/types/fromTransport.js";
import { Autotiler } from "../../engine/tile/autotiler.js";
import { RepairAction, RepairVTable } from "../action/types/repair.js";

const ROAD_FIX_TABLE = {
    0: 0,
    1: 5,
    2: 7,
    3: 11,
    4: 6,
    5: 10,
    6: 2,
    7: 14,
    8: 4,
    9: 1,
    10: 9,
    11: 13,
    12: 8,
    13: 12,
    14: 15,
    15: 3
};

const RIVER_FIX_TABLE = {
    0: 10,
    1: 43,
    2: 46,
    3: 6,
    4: 5,
    5: 45,
    6: 1,
    7: 0,

    8: 9,
    9: 29,
    10: 30,
    11: 28,
    12: 27,
    13: 44,
    14: 2,
    15: 8,

    16: 38,
    17: 36,
    18: 4,
    19: 34,
    20: 32,
    21: 41,
    22: 19,
    23: 14,

    24: 17,
    25: 12,
    26: 7,
    27: 37,
    28: 35,
    29: 42,
    30: 22,
    31: 25,

    32: 20,
    33: 23,
    34: 3,
    35: 33,
    36: 31,
    37: 40,
    38: 18,
    39: 13,

    40: 16,
    41: 11,
    42: 39,
    43: 21,
    44: 24,
    45: 15,
    46: 10,
    47: 26
};

const PATH_FIX_TABLE = {
    0: 8,
    1: 13,
    2: 12,
    3: 3,
    4: 14,
    5: 0,
    6: 9,
    7: 4, //Used for manual placement with PATH_FORM!
    8: 11,
    9: 10,
    10: 2,
    11: 5, //Used for manual placement with PATH_FORM!
    12: 1,
    13: 6, //Used for manual placement with PATH_FORM!
    14: 7, //Used for manual placement with PATH_FORM!
    15: 15//Used for manual placement with PATH_FORM!
};

const SHORE_FIX_TABLE = {
    0: 0, //NO
    1: 8,
    2: 10,
    3: 2,
    4: 9,
    5: 0,
    6: -1, //NO 
    7: 4,
    8: 11,
    9: -1, //NO
    10: 3,
    11: 6,
    12: 1,
    13: 5,
    14: 7,
    15: -1 //NO
};

const registerShape = function(tileManager, shapeID, texture, animation) {
    const shape = tileManager.getTileShape(shapeID);

    shape.addForm(tileManager.getAnimationID(texture, animation));
}

const registerShapesWithCountAndName = function(tileManager, shapeID, texture, name, count) {
    const shape = tileManager.getTileShape(shapeID);

    for(let i = 0; i < count; i++) {
        shape.addForm(tileManager.getAnimationID(texture, name + i));
    }
}

const registerShapesWithCountAndFixTableAndName = function(tileManager, shapeID, texture, name, count, fixTable) {
    const shape = tileManager.getTileShape(shapeID);

    for(let i = 0; i < count; i++) {
        shape.addForm(0);
    }

    for(let i = 0; i < count; i++) {
        const index = fixTable[i];

        if(index !== undefined && index !== -1) {
            shape.setForm(i, tileManager.getAnimationID(texture, name + index));
        }
    }
}

const registerShapesWithList = function(tileManager, shapeID, texture, list) {
    const shape = tileManager.getTileShape(shapeID);

    for(const animation of list) {
        shape.addForm(tileManager.getAnimationID(texture, animation));
    }
}

export const createTileShapes = function(gameContext) {
    const { tileManager, typeRegistry } = gameContext;

    for(let i = 0; i < TILE_SHAPE._COUNT; i++) {
        tileManager.createShape();
    }

    const setupAutotilerForShape = (shapeID, autotilerType, tags, reactiveAutoTags) => {
        const shape = tileManager.getTileShape(shapeID);

        shape.autoType = autotilerType;
        shape.autoTags = tags;
        shape.reactiveAutoTags = reactiveAutoTags;
    }

    registerShapesWithList(tileManager, TILE_SHAPE.GRASS_PLAINS, "tile:plains", ["plains_1", "plains_2", "plains_3", "plains_4", "plains_5", "plains_6", "plains_7", "plains_8"]);
    registerShapesWithList(tileManager, TILE_SHAPE.BOREAL_PLAINS, "tile:boreal", ["boreal_1", "boreal_2", "boreal_3", "boreal_4", "boreal_5", "boreal_6", "boreal_7", "boreal_8"]);
    registerShapesWithList(tileManager, TILE_SHAPE.ARCTIC_PLAINS, "tile:arctic", ["arctic_1", "arctic_2", "arctic_3", "arctic_4", "arctic_5", "arctic_6", "arctic_7", "arctic_8"]);
    registerShapesWithCountAndFixTableAndName(tileManager, TILE_SHAPE.ROAD, "tile:road", "", 16, ROAD_FIX_TABLE);
    registerShape(tileManager, TILE_SHAPE.VOLCANO, "tile:volcano", "ANIMATION_0");
    registerShapesWithCountAndFixTableAndName(tileManager, TILE_SHAPE.RIVER, "tile:river", "ANIMATION_", 48, RIVER_FIX_TABLE);
    registerShapesWithCountAndFixTableAndName(tileManager, TILE_SHAPE.SEA, "tile:river", "ANIMATION_", 48, RIVER_FIX_TABLE);
    registerShapesWithCountAndFixTableAndName(tileManager, TILE_SHAPE.SHORE, "tile:shore", "ANIMATION_", 16, SHORE_FIX_TABLE);
    registerShapesWithCountAndName(tileManager, TILE_SHAPE.ISLAND, "tile:water", "ANIMATION_ISLAND_", 4);
    registerShapesWithCountAndName(tileManager, TILE_SHAPE.SWIRL, "tile:water", "ANIMATION_SWIRL_", 4);
    registerShapesWithCountAndName(tileManager, TILE_SHAPE.ROCKS, "tile:water", "ANIMATION_ROCKS_", 4);
    registerShapesWithCountAndFixTableAndName(tileManager, TILE_SHAPE.PATH, "tile:path", "", 16, PATH_FIX_TABLE);

    registerShapesWithList(tileManager, TILE_SHAPE.ORE, "tile:ore_deposit", ["LEFT", "RIGHT"]);
    registerShapesWithList(tileManager, TILE_SHAPE.ORE_USED, "tile:ore_deposit", ["LEFT_USED", "RIGHT_USED"]);
    registerShapesWithList(tileManager, TILE_SHAPE.ORE_DEPLETED, "tile:ore_deposit", ["LEFT_DEPLETED", "RIGHT_DEPLETED"]);
    registerShapesWithCountAndName(tileManager, TILE_SHAPE.CANYON, "tile:canyon", "", 48);
    registerShapesWithCountAndName(tileManager, TILE_SHAPE.RAIL, "tile:rail", "", 16);
    registerShapesWithList(tileManager, TILE_SHAPE.JUNGLE, "tile:large_tiles", ["jungle_1", "jungle_2", "jungle_3", "jungle_4"]);
    registerShapesWithList(tileManager, TILE_SHAPE.MANGROVE, "tile:large_tiles", ["mangrove_1", "mangrove_2", "mangrove_3", "mangrove_4"]);
    registerShapesWithList(tileManager, TILE_SHAPE.GRASS_SHRUB, "tile:plains", ["shrub_1", "shrub_2", "shrub_3", "shrub_4", "shrub_5"]);
    registerShapesWithList(tileManager, TILE_SHAPE.GRASS_FOREST, "tile:plains", ["forest_1", "forest_2", "forest_3", "forest_4"]);
    registerShapesWithList(tileManager, TILE_SHAPE.GRASS_MOUNTAIN, "tile:plains", ["mountain_1", "mountain_2", "mountain_3", "mountain_4", "megamountain"]);
    registerShapesWithList(tileManager, TILE_SHAPE.GRASS_HILLS, "tile:plains", ["hills_1", "hills_2", "hills_3", "hills_4"]);
    registerShapesWithList(tileManager, TILE_SHAPE.BOREAL_FOREST, "tile:boreal", ["forest_1", "forest_2", "forest_3", "forest_4"]);
    registerShapesWithList(tileManager, TILE_SHAPE.BOREAL_MOUNTAIN, "tile:boreal", ["mountain_1", "mountain_2", "mountain_3", "mountain_4", "megamountain"]);
    registerShapesWithList(tileManager, TILE_SHAPE.BOREAL_HILLS, "tile:boreal", ["hills_1", "hills_2", "hills_3", "hills_4"]);
    registerShapesWithList(tileManager, TILE_SHAPE.ARCTIC_FOREST, "tile:arctic", ["forest_1", "forest_2", "forest_3", "forest_4"]);
    registerShapesWithList(tileManager, TILE_SHAPE.ARCTIC_MOUNTAIN, "tile:arctic", ["mountain_1", "mountain_2", "mountain_3", "mountain_4", "megamountain"]);
    registerShapesWithList(tileManager, TILE_SHAPE.ARCTIC_HILLS, "tile:arctic", ["hills_1", "hills_2", "hills_3", "hills_4"]);
    registerShapesWithList(tileManager, TILE_SHAPE.BRIDGE_H, "tile:bridge", ["7", "4", "6", "5"]); //FIX_TABLE applied prematurely!
    registerShapesWithList(tileManager, TILE_SHAPE.BRIDGE_V, "tile:bridge", ["2", "0", "1", "3"]); //FIX_TABLE applied prematurely!
    registerShapesWithList(tileManager, TILE_SHAPE.HIGH_BRIDGE, "tile:bridge", ["8", "9"]);
    registerShapesWithList(tileManager, TILE_SHAPE.MINE, "tile:other", ["mine_0", "mine_1"]);
    registerShapesWithList(tileManager, TILE_SHAPE.OTHER, "tile:other", ["marker_weak", "marker", "marker_protected", "cash_box", "overlay_0", "overlay_1", "overlay_2", "overlay_3", "jammer"]);

    setupAutotilerForShape(TILE_SHAPE.ROAD, Autotiler.TYPE.MIN_4, TILE_TAG.ROAD, TILE_TAG.ROAD | TILE_TAG.BRIDGE);
    setupAutotilerForShape(TILE_SHAPE.RIVER, Autotiler.TYPE.MIN_8, TILE_TAG.RIVER, TILE_TAG.RIVER | TILE_TAG.SHORE | TILE_TAG.SEA_ELEMENT);
    setupAutotilerForShape(TILE_SHAPE.SEA, Autotiler.TYPE.MIN_8, TILE_TAG.SEA, TILE_TAG.SEA | TILE_TAG.SHORE | TILE_TAG.SEA_ELEMENT);
    setupAutotilerForShape(TILE_SHAPE.BRIDGE_H, Autotiler.TYPE.MIN_2_HORIZONTAL, TILE_TAG.BRIDGE | TILE_TAG.BRIDGE_H, TILE_TAG.BRIDGE_H);
    setupAutotilerForShape(TILE_SHAPE.BRIDGE_V, Autotiler.TYPE.MIN_2_VERTICAL, TILE_TAG.BRIDGE | TILE_TAG.BRIDGE_V, TILE_TAG.BRIDGE_V);
    setupAutotilerForShape(TILE_SHAPE.SHORE, Autotiler.TYPE.MIN_4, TILE_TAG.SHORE, TILE_TAG.SEA | TILE_TAG.RIVER | TILE_TAG.SEA_ELEMENT | TILE_TAG.SHORE);
    setupAutotilerForShape(TILE_SHAPE.ISLAND, Autotiler.TYPE.NONE, TILE_TAG.SEA_ELEMENT, TILE_TAG.NONE);
    setupAutotilerForShape(TILE_SHAPE.SWIRL, Autotiler.TYPE.NONE, TILE_TAG.SEA_ELEMENT, TILE_TAG.NONE);
    setupAutotilerForShape(TILE_SHAPE.ROCKS, Autotiler.TYPE.NONE, TILE_TAG.SEA_ELEMENT, TILE_TAG.NONE);
    setupAutotilerForShape(TILE_SHAPE.RAIL, Autotiler.TYPE.MIN_4, TILE_TAG.RAIL, TILE_TAG.RAIL);
    setupAutotilerForShape(TILE_SHAPE.CANYON, Autotiler.TYPE.MIN_8, TILE_TAG.CANYON, TILE_TAG.CANYON);
    setupAutotilerForShape(TILE_SHAPE.MANGROVE, Autotiler.TYPE.NONE, TILE_TAG.SEA_ELEMENT, TILE_TAG.NONE);
    setupAutotilerForShape(TILE_SHAPE.HIGH_BRIDGE, Autotiler.TYPE.NONE, TILE_TAG.BRIDGE, TILE_TAG.NONE);
}

/*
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

    tileManager.registerTile(TILE_ID.BRIDGE_0, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE);
    tileManager.registerTile(TILE_ID.BRIDGE_1, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE);
    tileManager.registerTile(TILE_ID.BRIDGE_2, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE);
    tileManager.registerTile(TILE_ID.BRIDGE_3, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE);

    tileManager.registerTile(TILE_ID.BRIDGE_4, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE);
    tileManager.registerTile(TILE_ID.BRIDGE_5, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE);
    tileManager.registerTile(TILE_ID.BRIDGE_6, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE);
    tileManager.registerTile(TILE_ID.BRIDGE_7, TILE_TYPE.BRIDGE, TILE_TAG.BRIDGE);

    tileManager.registerTile(TILE_ID.HIGH_BRIDGE_0, TILE_TYPE.HIGH_BRIDGE, TILE_TAG.BRIDGE);
    tileManager.registerTile(TILE_ID.HIGH_BRIDGE_1, TILE_TYPE.HIGH_BRIDGE, TILE_TAG.BRIDGE);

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
    tileManager.loadAutotiler(AUTOTILER_TYPE.ROAD, Autotiler.TYPE.MIN_4, TILE_TAG.ROAD | TILE_TAG.BRIDGE | TILE_TAG.BRIDGE);
    tileManager.loadAutotiler(AUTOTILER_TYPE.RAIL, Autotiler.TYPE.MIN_4, TILE_TAG.RAIL);
    tileManager.loadAutotiler(AUTOTILER_TYPE.RIVER, Autotiler.TYPE.MIN_8, TILE_TAG.RIVER | TILE_TAG.SHORE | TILE_TAG.SEA_ELEMENT);
    tileManager.loadAutotiler(AUTOTILER_TYPE.SEA, Autotiler.TYPE.MIN_8, TILE_TAG.SEA | TILE_TAG.SHORE | TILE_TAG.SEA_ELEMENT);
    tileManager.loadAutotiler(AUTOTILER_TYPE.CANYON, Autotiler.TYPE.MIN_8, TILE_TAG.CANYON);
    tileManager.loadAutotiler(AUTOTILER_TYPE.BRIDGE_HORIZONTAL, Autotiler.TYPE.MIN_2_HORIZONTAL, TILE_TAG.BRIDGE);
    tileManager.loadAutotiler(AUTOTILER_TYPE.BRIDGE_VERTICAL, Autotiler.TYPE.MIN_2_VERTICAL, TILE_TAG.BRIDGE);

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
}
*/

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