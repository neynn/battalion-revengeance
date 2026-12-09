import { getFormLayer } from "../../../src/constants.js";
import { LAYER_TYPE, TILE_TYPE } from "../../../src/enums.js";
import { MAX_TILE_SHAPES } from "../../engine_constants.js";
import { getRandomElement } from "../../math/math.js";
import { autotile_by_value, Autotiler } from "../../tile/autotiler.js";
import { TileManager } from "../../tile/tileManager.js";
import { WorldMap } from "../worldMap.js";
import { Brush } from "./brush.js";

export const createFill = function() {
    return {
        "layerID": WorldMap.INVALID_LAYER_ID,
        "value": TileManager.TILE_ID.INVALID
    }
}

export const createBrushAction = function() {
    return {
        "layerID": WorldMap.INVALID_LAYER_ID,
        "tileX": WorldMap.OUT_OF_BOUNDS,
        "tileY": WorldMap.OUT_OF_BOUNDS,
        "oldID": TileManager.TILE_ID.INVALID
    }
}

export const MapEditor = function() {
    this.brush = new Brush();
    this.activityStack = [];

    this.targetLayer = WorldMap.INVALID_LAYER_ID;
    this.layerCount = 0;
    this.layerStates = [];
    this.layerAlpha = [];
    this.targetMap = null;

    this.isAutotiling = false;
    this.isInvertingOutOfBounds = false;
    this.isUsingPermutations = false;
}

MapEditor.LAYER_STATE = {
    VISIBLE: 0,
    HIDDEN: 1,
    EDIT: 2
};

MapEditor.prototype.erase = function(gameContext, tileX, tileY) {
    if(!this.targetMap || this.targetLayer === WorldMap.INVALID_LAYER_ID) {
        return;
    }

    const { tileManager } = gameContext;
    const { id, width, height } = this.brush;
    const startX = tileX - width;
    const startY = tileY - height;
    const endX = tileX + width;
    const endY = tileY + height;

    for(let i = startY; i <= endY; i++) {
        for(let j = startX; j <= endX; j++) {
            if(this.targetMap.isTileOutOfBounds(j, i)) {
                continue;
            }

            if(this.targetMap.getTile(this.targetLayer, j, i) !== TileManager.TILE_ID.EMPTY) {
                this.targetMap.setTile(TileManager.TILE_ID.EMPTY, this.targetLayer, j, i);
                this.targetMap.removeFlag(WorldMap.FLAG.TILE_PLACED_BY_HAND, j, i);
                this.targetMap.removeFlag(WorldMap.FLAG.FORCED_INVERSION, j, i);
                this.doAutotiling(gameContext, j, i);
            }
        }
    }
}

MapEditor.prototype.paint = function(gameContext, tileX, tileY) {
    if(!this.targetMap || this.targetLayer === WorldMap.INVALID_LAYER_ID) {
        return;
    }

    //TODO this is hacky but works for now.
    const { tileManager, typeRegistry } = gameContext;
    const { id, width, height, forms } = this.brush;
    const startX = tileX - width;
    const startY = tileY - height;
    const endX = tileX + width;
    const endY = tileY + height;

    for(let i = startY; i <= endY; i++) {
        for(let j = startX; j <= endX; j++) {
            if(this.targetMap.isTileOutOfBounds(j, i) || id === TILE_TYPE.NONE) {
                continue;
            }

            this.targetMap.setTile(id, LAYER_TYPE.TILE_TYPE, j, i);

            if(this.isAutotiling) {
                this.targetMap.removeFlag(WorldMap.FLAG.TILE_PLACED_BY_HAND, j, i);
            } else {
                this.targetMap.setFlag(WorldMap.FLAG.TILE_PLACED_BY_HAND, j, i);
            }

            if(this.isInvertingOutOfBounds) {
                this.targetMap.setFlag(WorldMap.FLAG.FORCED_INVERSION, j, i);
            } else {
                this.targetMap.removeFlag(WorldMap.FLAG.FORCED_INVERSION, j, i);
            }

            const { shapes } = typeRegistry.getTileType(id);

            for(let s = 0; s < MAX_TILE_SHAPES; s++) {
                const { allowRandom, shapeID } = shapes[s];
                const layerID = getFormLayer(s);

                if(allowRandom && this.isUsingPermutations) {
                    this.targetMap.setTile(tileManager.getTileShape(shapeID).getRandomFormIndex(), layerID, j, i); 
                } else {
                    this.targetMap.setTile(forms[s], layerID, j, i);
                }
            }

            this.doAutotiling(gameContext, j, i);
        }
    }
}

MapEditor.prototype.doAutotiling = function(gameContext, tileX, tileY) {
    if(!this.isAutotiling) {
        return;
    }

    const { typeRegistry, tileManager } = gameContext;
    const startX = tileX - 1;
    const startY = tileY - 1;
    const endX = tileX + 1;
    const endY = tileY + 1;

    for(let autoY = startY; autoY <= endY; autoY++) {
        for(let autoX = startX; autoX <= endX; autoX++) {
            if(this.targetMap.hasFlag(WorldMap.FLAG.TILE_PLACED_BY_HAND, autoX, autoY)) {
                continue;
            }

            const typeID = this.targetMap.getTile(LAYER_TYPE.TILE_TYPE, autoX, autoY);

            if(typeID === WorldMap.OUT_OF_BOUNDS) {
                continue;
            }
    
            const { shapes } = typeRegistry.getTileType(typeID);

            for(let s = 0; s < MAX_TILE_SHAPES; s++) {
                const { shapeID } = shapes[s];
                const shapeType = tileManager.getTileShape(shapeID);

                if(shapeType.autoType === Autotiler.TYPE.NONE || this.targetMap.isTileOutOfBounds(autoX, autoY)) {
                    continue;
                }

                const layerID = getFormLayer(s);
                const formID = autotile_by_value(shapeType.autoType, autoX, autoY, (x, y) => {
                    const nextID = this.targetMap.getTile(LAYER_TYPE.TILE_TYPE, x, y);

                    if(nextID === WorldMap.OUT_OF_BOUNDS) {
                        if(this.targetMap.hasFlag(WorldMap.FLAG.FORCED_INVERSION, autoX, autoY)) {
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
                        if(shapeType.reactiveAutoTags & nextShape.autoTags) {
                            return Autotiler.RESPONSE.VALID;  
                        }
                    }

                    return Autotiler.RESPONSE.INVALID;
                });

                this.targetMap.setTile(formID, layerID, autoX, autoY);
            }
        }
    }    
}

MapEditor.prototype.undo = function(gameContext) {
    if(this.activityStack.length === 0 || !this.targetMap) {
        return;
    }

    const { actions } = this.activityStack.pop();

    for(const { layerID, tileX, tileY, oldID } of actions) {
        this.targetMap.setTile(oldID, layerID, tileX, tileY);
    }
}

MapEditor.prototype.resetLayerStates = function() {
    for(let i = 0; i < this.layerCount; i++) {
        this.layerStates[i] = MapEditor.LAYER_STATE.VISIBLE;
        this.layerAlpha[i] = 1;
    }

    this.targetLayer = WorldMap.INVALID_LAYER_ID;
}

MapEditor.prototype.getLayerState = function(layerID) {
    if(layerID < 0 || layerID >= this.layerCount) {
        return MapEditor.LAYER_STATE.VISIBLE;
    }
    
    return this.layerStates[layerID];
}

MapEditor.prototype.getLayerAlpha = function(layerID) {
    if(layerID < 0 || layerID >= this.layerCount) {
        return 0;
    }

    return this.layerAlpha[layerID];
}

MapEditor.prototype.setTargetLayer = function(layerID) {
    if(layerID < 0 || layerID >= this.layerCount) {
        this.resetLayerStates();
        return;
    }

    for(let i = 0; i < this.layerCount; i++) {
        this.layerAlpha[i] = 0.5;
        this.layerStates[i] = MapEditor.LAYER_STATE.VISIBLE;
    }

    this.layerStates[layerID] = MapEditor.LAYER_STATE.EDIT;
    this.layerAlpha[layerID] = 1;
    this.targetLayer = layerID;
}

MapEditor.prototype.toggleLayerState = function(layerID) {
    if(layerID < 0 || layerID >= this.layerCount) {
        return MapEditor.LAYER_STATE.VISIBLE;
    }

    switch(this.layerStates[layerID]) {
        case MapEditor.LAYER_STATE.VISIBLE: {
            this.layerStates[layerID] = MapEditor.LAYER_STATE.EDIT;

            if(this.targetLayer !== WorldMap.INVALID_LAYER_ID) {
                this.layerStates[this.targetLayer] = MapEditor.LAYER_STATE.VISIBLE;
            }

            this.targetLayer = layerID;
            this.layerAlpha[layerID] = 1;

            for(let i = 0; i < this.layerCount; i++) {
                if(this.layerStates[i] === MapEditor.LAYER_STATE.VISIBLE) {
                    this.layerAlpha[i] = 0.5;
                }
            }

            break;
        }
        case MapEditor.LAYER_STATE.HIDDEN: {
            this.layerStates[layerID] = MapEditor.LAYER_STATE.VISIBLE;

            if(this.targetLayer === WorldMap.INVALID_LAYER_ID) {
                this.layerAlpha[layerID] = 1;
            } else {
                this.layerAlpha[layerID] = 0.5;
            }

            break;
        }
        case MapEditor.LAYER_STATE.EDIT: {
            this.layerStates[layerID] = MapEditor.LAYER_STATE.HIDDEN;
            this.layerAlpha[layerID] = 0;
            this.targetLayer = WorldMap.INVALID_LAYER_ID;

            for(let i = 0; i < this.layerCount; i++) {
                if(this.layerStates[i] === MapEditor.LAYER_STATE.VISIBLE) {
                    this.layerAlpha[i] = 1;
                }
            }

            break;
        }
    }

    return this.layerStates[layerID];
}

MapEditor.prototype.togglePermutation = function() {
    this.isUsingPermutations = !this.isUsingPermutations;
}

MapEditor.prototype.toggleInversion = function() {
    //Only toggle if using autotiler.
    if(this.isAutotiling) {
        this.isInvertingOutOfBounds = !this.isInvertingOutOfBounds;
    }
}

MapEditor.prototype.toggleAutotiling = function() {
    this.isAutotiling = !this.isAutotiling;

    //If disabling autotiler, then also disable inverting.
    if(!this.isAutotiling) {
        this.isInvertingOutOfBounds = false;
    }
}

MapEditor.prototype.isErasing = function() {
    return this.brush.id === TileManager.TILE_ID.EMPTY;
}

MapEditor.prototype.toggleEraser = function() {
    return this.brush.toggleEraser();
}

MapEditor.prototype.setBrush = function(id, name) {
    this.brush.setBrush(id, name);
}

MapEditor.prototype.resetBrush = function() {
    this.brush.reset();
}

MapEditor.prototype.setTargetMap = function(worldMap) {
    const { layers } = worldMap;

    this.activityStack.length = 0;
    this.layerStates.length = 0;
    this.layerAlpha.length = 0;
    this.layerCount = layers.length;
    this.targetMap = worldMap;

    for(let i = 0; i < this.layerCount; i++) {
        this.layerStates[i] = MapEditor.LAYER_STATE.VISIBLE;
        this.layerAlpha[i] = 1;
    }

    this.targetLayer = WorldMap.INVALID_LAYER_ID;
}

MapEditor.prototype.removeTargetMap = function() {
    this.targetMap = null;
    this.targetLayer = WorldMap.INVALID_LAYER_ID;
}