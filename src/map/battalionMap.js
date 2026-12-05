import { LAYER_DATA_TYPE } from "../../engine/layer/layerData.js";
import { WorldMap } from "../../engine/map/worldMap.js";
import { JAMMER_TILES_WITH_NEIGHBORS } from "../constants.js";
import { Building } from "../entity/building.js";
import { Mine } from "../entity/mine.js";
import { downgradeOre } from "../enumHelpers.js";
import { CLIMATE_TYPE, TILE_ID, TILE_TYPE } from "../enums.js";
import { TextRegistry } from "../registry/textRegistry.js";
import { JammerTile } from "./jammerTile.js";
import { Pathfinder } from "./pathfinder.js";

export const BattalionMap = function(id, width, height) {
    WorldMap.call(this, id, width, height);

    this.scenario = null;
    this.name = "MAP_NAME";
    this.climate = CLIMATE_TYPE.TEMPERATE;
    this.buildings = [];
    this.mines = [];
    this.jammers = new Map();
    this.localization = new Map();
    this.pathfinder = new Pathfinder(width, height);
    this.nextMineID = 1;
    this.useGlobalClimate = false;

    this.createLayer(LAYER_DATA_TYPE.U16); //Bottom
    this.createLayer(LAYER_DATA_TYPE.U16); //Middle
    this.createLayer(LAYER_DATA_TYPE.U16); //Top
    this.createLayer(LAYER_DATA_TYPE.S8).fill(-1); //building_index
    this.createLayer(LAYER_DATA_TYPE.S16).fill(-1); //mine_index
}

BattalionMap.LAYER = {
    BOTTOM: 0,
    MIDDLE: 1,
    TOP: 2,
    BUILDING: 3,
    MINE: 4
};

BattalionMap.SEARCH_ORDER = [
    BattalionMap.LAYER.TOP,
    BattalionMap.LAYER.MIDDLE,
    BattalionMap.LAYER.BOTTOM
];

BattalionMap.prototype = Object.create(WorldMap.prototype);
BattalionMap.prototype.constructor = BattalionMap;

BattalionMap.prototype.explodeTile = function(gameContext, tileX, tileY) {
    const { tileManager, typeRegistry } = gameContext;

    if(this.isTileOutOfBounds(tileX, tileY)) {
        return;
    }

    for(const layerID of BattalionMap.SEARCH_ORDER) {
        const typeID = this.getTile(layerID, tileX, tileY);
        const logicalID = tileManager.getLogicalID(typeID);
        const { canExplode } = typeRegistry.getTileType(logicalID);

        if(canExplode) {
            this.setTile(TILE_ID.NONE, layerID, tileX, tileY);
        }
    }
}

BattalionMap.prototype.getClimateType = function(gameContext, tileX, tileY) {
    const { tileManager, typeRegistry } = gameContext;

    //Maps may have a global climate that overrides all.
    if(this.useGlobalClimate) {
        return typeRegistry.getClimateType(this.climate);
    }

    if(!this.isTileOutOfBounds(tileX, tileY)) {
        for(const layerID of BattalionMap.SEARCH_ORDER) {
            const typeID = this.getTile(layerID, tileX, tileY);
            const logicalID = tileManager.getLogicalID(typeID);
            const { climate } = typeRegistry.getTileType(logicalID);

            //A climate type of NONE means falling through. This allows roads to be climate agnostic.
            //By default, every TileType has a climate of NONE.
            if(climate !== CLIMATE_TYPE.NONE) {
                return typeRegistry.getClimateType(climate);
            }
        }
    }

    return typeRegistry.getClimateType(this.climate);
}

BattalionMap.prototype.downgradeOreTile = function(tileX, tileY) {
    for(const layerID of BattalionMap.SEARCH_ORDER) {
        const tileID = this.getTile(layerID, tileX, tileY);
        const oreID = downgradeOre(tileID);

        this.setTile(oreID, layerID, tileX, tileY);
    }
}

BattalionMap.prototype.getTileType = function(gameContext, tileX, tileY) {
    const { tileManager, typeRegistry } = gameContext;

    if(this.isTileOutOfBounds(tileX, tileY)) {
        return typeRegistry.getTileType(TILE_TYPE.NONE);
    }

    for(const layerID of BattalionMap.SEARCH_ORDER) {
        const typeID = this.getTile(layerID, tileX, tileY);
        const logicalID = tileManager.getLogicalID(typeID);

        if(logicalID !== TILE_TYPE.NONE) {
            return typeRegistry.getTileType(logicalID);
        }
    }

    return typeRegistry.getTileType(TILE_TYPE.NONE);
}

BattalionMap.prototype.getTileName = function(gameContext, tileX, tileY) {
    const { textRegistry } = gameContext;
    const index = this.getIndex(tileX, tileY);
    const localization = this.localization.get(index);

    if(localization && localization.name !== TextRegistry.INVALID_ID) {
        return textRegistry.getScenarioTranslation(localization.name);
    }

    const { name } = this.getTileType(gameContext, tileX, tileY);

    return textRegistry.getSystemTranslation(name);
}

BattalionMap.prototype.getTileDesc = function(gameContext, tileX, tileY) {
    const { textRegistry } = gameContext;
    const index = this.getIndex(tileX, tileY);
    const localization = this.localization.get(index);

    if(localization && localization.desc !== TextRegistry.INVALID_ID) {
        return textRegistry.getScenarioTranslation(localization.desc);
    }

    const { desc } = this.getTileType(gameContext, tileX, tileY);

    return textRegistry.getSystemTranslation(desc);
}

BattalionMap.prototype.removeLocalization = function(tileX, tileY) {
    const index = this.getIndex(tileX, tileY);

    if(this.localization.has(index)) {
        this.localization.delete(index);
    }
}

BattalionMap.prototype.localizeTile = function(tileX, tileY, nameID, descID) {
    const index = this.getIndex(tileX, tileY);

    if(index !== WorldMap.OUT_OF_BOUNDS && !this.localization.has(index)) {
        this.localization.set(index, {
            "name": nameID,
            "desc": descID
        });
    }
}

BattalionMap.prototype.hasMine = function(tileX, tileY) {
    return this.getTile(BattalionMap.LAYER.MINE, tileX, tileY) !== -1;
}

BattalionMap.prototype.createMine = function(gameContext, type, tileX, tileY) {
    const { typeRegistry } = gameContext;
    const mineType = typeRegistry.getMineType(type);
    const index = this.mines.length;
    const mine = new Mine(mineType);

    this.mines.push(mine);

    if(!this.hasMine(tileX, tileY)) {
        this.setTile(index, BattalionMap.LAYER.MINE, tileX, tileY);

        mine.tileX = tileX;
        mine.tileY = tileY;
    }

    return mine;
}

BattalionMap.prototype.getMine = function(tileX, tileY) {
    const index = this.getTile(BattalionMap.LAYER.MINE, tileX, tileY);

    if(index === -1) {
        return null;
    }

    return this.mines[index];
}

BattalionMap.prototype.removeMine = function(tileX, tileY) {
    const index = this.getTile(BattalionMap.LAYER.MINE, tileX, tileY);

    if(index === -1) {
        return;
    }

    const replaceMine = this.mines[this.mines.length - 1];

    this.mines[index] = replaceMine;
    this.mines.pop();

    //Put the lastMines updated index at the correct position.
    this.setTile(index, BattalionMap.LAYER.MINE, replaceMine.tileX, replaceMine.tileY);
    //Remove the destroyed mines index from the map.
    this.setTile(-1, BattalionMap.LAYER.MINE, tileX, tileY);
}

BattalionMap.prototype.isMinePlaceable = function(gameContext, tileX, tileY, mineCategory) {
    const tileType = this.getTileType(gameContext, tileX, tileY);

    if(!tileType.allowsMine(mineCategory)) {
        return false;
    }

    if(this.hasMine(tileX, tileY)) {
        return false;
    }

    return true;
}

BattalionMap.prototype.hasBuilding = function(tileX, tileY) {
    return this.getTile(BattalionMap.LAYER.BUILDING, tileX, tileY) !== -1;
}

BattalionMap.prototype.createBuilding = function(gameContext, type, tileX, tileY) {
    const { typeRegistry } = gameContext;
    const buildingType = typeRegistry.getBuildingType(type);
    const index = this.buildings.length;
    const building = new Building(index, buildingType);

    this.buildings.push(building);

    if(!this.hasBuilding(tileX, tileY)) {
        this.setTile(index, BattalionMap.LAYER.BUILDING, tileX, tileY);

        building.tileX = tileX;
        building.tileY = tileY;
    }

    return building;
}

BattalionMap.prototype.getBuilding = function(tileX, tileY) {
    const index = this.getTile(BattalionMap.LAYER.BUILDING, tileX, tileY);

    if(index === -1) {
        return null;
    }

    return this.buildings[index];
}

BattalionMap.prototype.addJammer = function(entityX, entityY, entityID, teamID, jammerRange, jammerFlags) {
    const tileDeltas = JAMMER_TILES_WITH_NEIGHBORS[jammerRange];

    for(let i = 0; i < tileDeltas.length; i += 3) {
        const tileX = entityX + tileDeltas[i];
        const tileY = entityY + tileDeltas[i + 1];
        const index = this.getIndex(tileX, tileY);

        if(index !== WorldMap.OUT_OF_BOUNDS) {
            const jammerTile = this.jammers.get(index);

            if(jammerTile) {
                jammerTile.addBlocker(entityID, teamID, jammerFlags);
            } else {
                const newTile = new JammerTile(tileX, tileY);

                newTile.addBlocker(entityID, teamID, jammerFlags);

                this.jammers.set(index, newTile);
            }
        }
    }
}

BattalionMap.prototype.removeJammer = function(entityX, entityY, entityID, teamID, jammerRange, jammerFlags) {
    const tileDeltas = JAMMER_TILES_WITH_NEIGHBORS[jammerRange];
    
    for(let i = 0; i < tileDeltas.length; i += 3) {
        const tileX = entityX + tileDeltas[i];
        const tileY = entityY + tileDeltas[i + 1];
        const index = this.getIndex(tileX, tileY);
        const jammerTile = this.jammers.get(index);

        if(jammerTile) {
            jammerTile.removeBlocker(entityID, teamID, jammerFlags);

            if(jammerTile.isEmpty()) {
                this.jammers.delete(index);
            }
        }
    }
}

BattalionMap.prototype.isJammed = function(gameContext, tileX, tileY, teamID, flags) {
    const index = this.getIndex(tileX, tileY);
    const jammerTile = this.jammers.get(index);

    if(!jammerTile) {
        return false;
    }

    return jammerTile.isJammed(gameContext, teamID, flags);
}

BattalionMap.prototype.decodeLayers = function(data) {
    let ptr = 0;
    const layerCount = data[ptr++];
    const bottomWidth = data[ptr++];
    const middleWidth = data[ptr++];
    const topWidth = data[ptr++];

    this.getLayer(BattalionMap.LAYER.BOTTOM).decode(data, bottomWidth, ptr);
    this.getLayer(BattalionMap.LAYER.MIDDLE).decode(data, middleWidth, ptr + bottomWidth);
    this.getLayer(BattalionMap.LAYER.TOP).decode(data, topWidth, ptr + bottomWidth + middleWidth);
}

BattalionMap.prototype.shuffleTiles = function(gameContext) {
    const { tileManager } = gameContext;

    for(let i = 0; i < this.height; i++) {
        for(let j = 0; j < this.width; j++) {
            for(const layerId of BattalionMap.SEARCH_ORDER) {
                const tileId = this.getTile(layerId, j, i);
                const tileDefinition = tileManager.getDefinition(tileId);

                this.setTile(tileDefinition.getRandomVariant(), layerId, j, i);
            }
        }
    }
}

BattalionMap.prototype.encodeLayers = function() {
    const bottomLayer = this.getLayer(BattalionMap.LAYER.BOTTOM).encode();
    const middleLayer = this.getLayer(BattalionMap.LAYER.MIDDLE).encode();
    const topLayer = this.getLayer(BattalionMap.LAYER.TOP).encode();
    const data = [];
    let ptr = 0;

    data[ptr++] = 3;
    data[ptr++] = bottomLayer.length;
    data[ptr++] = middleLayer.length;
    data[ptr++] = topLayer.length;

    for(let i = 0; i < bottomLayer.length; i++) {
        data[ptr++] = bottomLayer[i];
    }

    for(let i = 0; i < middleLayer.length; i++) {
        data[ptr++] = middleLayer[i]
    }

    for(let i = 0; i < topLayer.length; i++) {
        data[ptr++] = topLayer[i];
    }

    return data;
}