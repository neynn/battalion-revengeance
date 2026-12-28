import { Action } from "../../../engine/action/action.js";
import { ActionIntent } from "../../../engine/action/actionIntent.js";
import { EntityManager } from "../../../engine/entity/entityManager.js";
import { WorldMap } from "../../../engine/map/worldMap.js";
import { ACTION_TYPE, ENTITY_CATEGORY, LAYER_TYPE, TILE_TYPE } from "../../enums.js";
import { killEntity } from "../../systems/spawn.js";
import { playExplosion } from "../../systems/sprite.js";

const createExplodeTileIntent = function(tileX, tileY, result) {
    return new ActionIntent(ACTION_TYPE.EXPLODE_TILE, {
        "tileX": tileX,
        "tileY": tileY,
        "result": result
    });
}

const createExplodeTileData = function() {
    return {
        "entityID": EntityManager.INVALID_ID,
        "tileX": WorldMap.OUT_OF_BOUNDS,
        "tileY": WorldMap.OUT_OF_BOUNDS,
        "result": TILE_TYPE.NONE
    }
}

const fillExplodeTilePlan = function(gameContext, executionPlan, actionIntent) {
    const { world, typeRegistry } = gameContext;
    const { tileX, tileY, result } = actionIntent;
    const entity = world.getEntityAt(tileX, tileY);
    let entityID = EntityManager.INVALID_ID;

    if(entity && entity.config.category !== ENTITY_CATEGORY.AIR) {
        entityID = entity.getID();
    }
    
    const data = createExplodeTileData();

    data.entityID = entityID;
    data.tileX = tileX;
    data.tileY = tileY;

    //If the result is not given by the scenario, then fall back to the default result.
    if(result === TILE_TYPE.NONE) {
        const worldMap = world.getWorldMap();
        const targetTile = worldMap.getTile(LAYER_TYPE.TILE_TYPE, tileX, tileY);
        const { explodeResult } = typeRegistry.getTileType(targetTile);

        data.result = explodeResult;
    } else {
        data.result = result;
    }

    executionPlan.setData(data);
}

const executeExplodeTile = function(gameContext, data) {
    const { teamManager, world, typeRegistry } = gameContext;
    const { entityManager } = world;
    const { entityID, tileX, tileY, result } = data;
    const worldMap = world.getWorldMap();

    if(entityID !== EntityManager.INVALID_ID) {
        const entity = entityManager.getEntity(entityID);

        entity.setHealth(0);

        killEntity(gameContext, entity);
    }

    worldMap.setTile(result, LAYER_TYPE.TILE_TYPE, tileX, tileY);
    teamManager.updateStatus(gameContext);
}

export const ExplodeTileVTable = {
    createIntent: createExplodeTileIntent,
    createData: createExplodeTileData,
    fillPlan: fillExplodeTilePlan,
    execute: executeExplodeTile
};

export const ExplodeTileAction = function() {
    Action.call(this);
}

ExplodeTileAction.prototype = Object.create(Action.prototype);
ExplodeTileAction.prototype.constructor = ExplodeTileAction;

ExplodeTileAction.prototype.onStart = function(gameContext, data) {
    const { world, spriteRegistry } = gameContext;
    const { entityManager } = world;
    const { entityID, tileX, tileY } = data;

    playExplosion(gameContext, tileX, tileY);

    if(entityID !== EntityManager.INVALID_ID) {
        const entity = entityManager.getEntity(entityID);

        spriteRegistry.destroyEntitySprite(gameContext, entity);
    }
}

ExplodeTileAction.prototype.onEnd = function(gameContext, data) {
    const { world } = gameContext;
    const { tileX, tileY } = data;
    const worldMap = world.getWorldMap();

    worldMap.removeLocalization(tileX, tileY);
    worldMap.clearTile(LAYER_TYPE.BASE_FORM, tileX, tileY);
    worldMap.clearTile(LAYER_TYPE.DECO_FORM, tileX, tileY);
    worldMap.clearTile(LAYER_TYPE.TOP_FORM, tileX, tileY);
    worldMap.doAutotiling(gameContext, tileX, tileY, 1);
}