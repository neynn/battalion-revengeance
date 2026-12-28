import { MAX_TILE_SHAPES } from "../../engine/engine_constants.js";
import { LAYER_DATA_TYPE } from "../../engine/layer/layerData.js";
import { WorldMap } from "../../engine/map/worldMap.js";
import { autotile_by_value, Autotiler } from "../../engine/tile/autotiler.js";
import { getFormLayer } from "../constants.js";
import { Building } from "../entity/building.js";
import { Mine } from "../entity/mine.js";
import { CLIMATE_TYPE, LAYER_TYPE, TILE_TYPE } from "../enums.js";
import { JAMMER_TILES_WITH_NEIGHBORS } from "../jammerData.js";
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

    this.createLayer(LAYER_DATA_TYPE.U8); //TileType
    this.createLayer(LAYER_DATA_TYPE.U8); //BaseForm
    this.createLayer(LAYER_DATA_TYPE.U8); //DecoForm
    this.createLayer(LAYER_DATA_TYPE.U8); //TopForm
    this.createLayer(LAYER_DATA_TYPE.S8).fill(-1); //building_index
    this.createLayer(LAYER_DATA_TYPE.S16).fill(-1); //mine_index
}

BattalionMap.prototype = Object.create(WorldMap.prototype);
BattalionMap.prototype.constructor = BattalionMap;

BattalionMap.prototype.doAutotiling = function(gameContext, tileX, tileY, range) {
    const { typeRegistry, tileManager } = gameContext;
    const startX = tileX - range;
    const startY = tileY - range;
    const endX = tileX + range;
    const endY = tileY + range;

    for(let autoY = startY; autoY <= endY; autoY++) {
        for(let autoX = startX; autoX <= endX; autoX++) {
            if(this.hasFlag(WorldMap.FLAG.TILE_PLACED_BY_HAND, autoX, autoY)) {
                continue;
            }

            const typeID = this.getTile(LAYER_TYPE.TILE_TYPE, autoX, autoY);

            if(typeID === WorldMap.OUT_OF_BOUNDS) {
                continue;
            }
    
            const { shapes } = typeRegistry.getTileType(typeID);

            for(let s = 0; s < MAX_TILE_SHAPES; s++) {
                const { shapeID } = shapes[s];
                const shapeType = tileManager.getTileShape(shapeID);

                if(shapeType.autoType === Autotiler.TYPE.NONE || this.isTileOutOfBounds(autoX, autoY)) {
                    continue;
                }

                const layerID = getFormLayer(s);
                const formID = autotile_by_value(shapeType.autoType, autoX, autoY, (x, y) => {
                    const nextID = this.getTile(LAYER_TYPE.TILE_TYPE, x, y);

                    if(nextID === WorldMap.OUT_OF_BOUNDS) {
                        if(this.hasFlag(WorldMap.FLAG.FORCED_INVERSION, autoX, autoY)) {
                            return Autotiler.RESPONSE.INVALID;
                        } else {
                            return Autotiler.RESPONSE.VALID;
                        }
                    }

                    const nextType = typeRegistry.getTileType(nextID);

                    for(let ns = 0; ns < MAX_TILE_SHAPES; ns++) {
                        const nextShapeID = nextType.shapes[ns].shapeID;
                        const nextShape = tileManager.getTileShape(nextShapeID);

                        //Does the next shape posess the needed autoTags that the checker reacts to?
                        if(shapeType.autoReactsTo(nextShape)) {
                            return Autotiler.RESPONSE.VALID;  
                        }
                    }

                    return Autotiler.RESPONSE.INVALID;
                });

                this.setTile(formID, layerID, autoX, autoY);
            }
        }
    }    
}

BattalionMap.prototype.explodeTile = function(gameContext, tileX, tileY) {
    const { typeRegistry } = gameContext;

    if(this.isTileOutOfBounds(tileX, tileY)) {
        return;
    }

    const typeID = this.getTile(LAYER_TYPE.TILE_TYPE, tileX, tileY);
    const { explodeResult } = typeRegistry.getTileType(typeID);

    if(explodeResult !== TILE_TYPE.NONE) {
        this.setTile(explodeResult, LAYER_TYPE.TILE_TYPE, tileX, tileY);
        this.clearTile(LAYER_TYPE.BASE_FORM, tileX, tileY);
        this.clearTile(LAYER_TYPE.DECO_FORM, tileX, tileY);
        this.clearTile(LAYER_TYPE.TOP_FORM, tileX, tileY);
        this.doAutotiling(gameContext, tileX, tileY, 1);
    }
}

BattalionMap.prototype.getClimateType = function(gameContext, tileX, tileY) {
    const { typeRegistry } = gameContext;

    //Maps may have a global climate that overrides all.
    if(this.useGlobalClimate) {
        return typeRegistry.getClimateType(this.climate);
    }

    if(this.isTileOutOfBounds(tileX, tileY)) {
        return typeRegistry.getClimateType(this.climate);
    }

    const typeID = this.getTile(LAYER_TYPE.TILE_TYPE, tileX, tileY);
    const { climate } = typeRegistry.getTileType(typeID);

    //A climate type of NONE means falling through. This allows roads to be climate agnostic.
    //By default, every TileType has a climate of NONE.
    if(climate !== CLIMATE_TYPE.NONE) {
        return typeRegistry.getClimateType(climate);
    } else {
        return typeRegistry.getClimateType(this.climate);
    }
}

BattalionMap.prototype.downgradeOreTile = function(gameContext, tileX, tileY) {
    const { typeRegistry } = gameContext;
    const typeID = this.getTile(LAYER_TYPE.TILE_TYPE, tileX, tileY);
    const { oreDowngradeResult } = typeRegistry.getTileType(typeID);

    if(oreDowngradeResult !== TILE_TYPE.NONE) {
        this.setTile(oreDowngradeResult, LAYER_TYPE.TILE_TYPE, tileX, tileY);
    }
}

BattalionMap.prototype.getTileType = function(gameContext, tileX, tileY) {
    const { typeRegistry } = gameContext;

    if(this.isTileOutOfBounds(tileX, tileY)) {
        return typeRegistry.getTileType(TILE_TYPE.NONE);
    }

    const typeID = this.getTile(LAYER_TYPE.TILE_TYPE, tileX, tileY);

    return typeRegistry.getTileType(typeID);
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
    return this.getTile(LAYER_TYPE.MINE, tileX, tileY) !== -1;
}

BattalionMap.prototype.createMine = function(gameContext, type, tileX, tileY) {
    const { typeRegistry } = gameContext;
    const mineType = typeRegistry.getMineType(type);
    const index = this.mines.length;
    const mine = new Mine(mineType);

    this.mines.push(mine);

    if(!this.hasMine(tileX, tileY)) {
        this.setTile(index, LAYER_TYPE.MINE, tileX, tileY);

        mine.tileX = tileX;
        mine.tileY = tileY;
    }

    return mine;
}

BattalionMap.prototype.getMine = function(tileX, tileY) {
    const index = this.getTile(LAYER_TYPE.MINE, tileX, tileY);

    if(index === -1) {
        return null;
    }

    return this.mines[index];
}

BattalionMap.prototype.removeMine = function(tileX, tileY) {
    const index = this.getTile(LAYER_TYPE.MINE, tileX, tileY);

    if(index === -1) {
        return;
    }

    const replaceMine = this.mines[this.mines.length - 1];

    this.mines[index] = replaceMine;
    this.mines.pop();

    //Put the lastMines updated index at the correct position.
    this.setTile(index, LAYER_TYPE.MINE, replaceMine.tileX, replaceMine.tileY);
    //Remove the destroyed mines index from the map.
    this.setTile(-1, LAYER_TYPE.MINE, tileX, tileY);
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
    return this.getTile(LAYER_TYPE.BUILDING, tileX, tileY) !== -1;
}

BattalionMap.prototype.createBuilding = function(gameContext, type, tileX, tileY) {
    const { typeRegistry } = gameContext;
    const buildingType = typeRegistry.getBuildingType(type);
    const index = this.buildings.length;
    const building = new Building(index, buildingType);

    this.buildings.push(building);

    if(!this.hasBuilding(tileX, tileY)) {
        this.setTile(index, LAYER_TYPE.BUILDING, tileX, tileY);

        building.tileX = tileX;
        building.tileY = tileY;
    }

    return building;
}

BattalionMap.prototype.getBuilding = function(tileX, tileY) {
    const index = this.getTile(LAYER_TYPE.BUILDING, tileX, tileY);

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
    const typeWidth = data[ptr++];
    const baseFormWidth = data[ptr++];
    const decoFormWidth = data[ptr++];
    const topFormWith = data[ptr++];

    this.getLayer(LAYER_TYPE.TILE_TYPE).decode(data, typeWidth, ptr);
    this.getLayer(LAYER_TYPE.BASE_FORM).decode(data, baseFormWidth, ptr + typeWidth);
    this.getLayer(LAYER_TYPE.DECO_FORM).decode(data, decoFormWidth, ptr + typeWidth + baseFormWidth);
    this.getLayer(LAYER_TYPE.TOP_FORM).decode(data, topFormWith, ptr + typeWidth + baseFormWidth + decoFormWidth);
}

BattalionMap.prototype.shuffleTiles = function(gameContext) {
    const { tileManager, typeRegistry } = gameContext;

    for(let i = 0; i < this.height; i++) {
        for(let j = 0; j < this.width; j++) {
            const typeID = this.getTile(LAYER_TYPE.TILE_TYPE, j, i);
            const { shapes } = typeRegistry.getTileType(typeID);
            
            for(let s = 0; s < MAX_TILE_SHAPES; s++) {
                const { allowRandom, shapeID } = shapes[s];

                if(allowRandom) {
                    const layerID = getFormLayer(s);
                    const tileShape = tileManager.getTileShape(shapeID);
                    const form = tileShape.getRandomFormIndex();

                    this.setTile(form, layerID, j, i);
                }
            }
        }
    }
}

BattalionMap.prototype.encodeLayers = function() {
    const tileTypeLayer = this.getLayer(LAYER_TYPE.TILE_TYPE).encode();
    const baseFormLayer = this.getLayer(LAYER_TYPE.BASE_FORM).encode();
    const decoFormLayer = this.getLayer(LAYER_TYPE.DECO_FORM).encode();
    const topFormLayer = this.getLayer(LAYER_TYPE.TOP_FORM).encode();
    const data = [];
    let ptr = 0;

    data[ptr++] = 4;
    data[ptr++] = tileTypeLayer.length;
    data[ptr++] = baseFormLayer.length;
    data[ptr++] = decoFormLayer.length;
    data[ptr++] = topFormLayer.length;

    for(let i = 0; i < tileTypeLayer.length; i++) {
        data[ptr++] = tileTypeLayer[i];
    }

    for(let i = 0; i < baseFormLayer.length; i++) {
        data[ptr++] = baseFormLayer[i];
    }

    for(let i = 0; i < decoFormLayer.length; i++) {
        data[ptr++] = decoFormLayer[i];
    }

    for(let i = 0; i < topFormLayer.length; i++) {
        data[ptr++] = topFormLayer[i];
    }

    return data;
}