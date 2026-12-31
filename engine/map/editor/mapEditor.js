import { getFormLayer } from "../../../src/constants.js";
import { LAYER_TYPE, TILE_TYPE } from "../../../src/enums.js";
import { MAX_SHAPES_PER_TILE } from "../../engine_constants.js";
import { WorldMap } from "../worldMap.js";
import { Brush } from "./brush.js";
import { EditorActivityStack } from "./editorActivity.js";

export const MapEditor = function() {
    this.brush = new Brush();
    this.activityStack = new EditorActivityStack();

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

MapEditor.prototype.useBrush = function(gameContext, tileX, tileY) {
    switch(this.brush.mode) {
        case Brush.MODE.ERASE: {
            this.erase(gameContext, tileX, tileY);
            break;
        }
        case Brush.MODE.PAINT: {
            this.paint(gameContext, tileX, tileY);
            break;
        }
    }
}

MapEditor.prototype.erase = function(gameContext, tileX, tileY) {
    if(!this.targetMap || this.targetLayer === WorldMap.INVALID_LAYER_ID) {
        return;
    }

    const { tileManager } = gameContext;
    const { width, height } = this.brush;
    const startX = tileX - width;
    const startY = tileY - height;
    const endX = tileX + width;
    const endY = tileY + height;

    for(let i = startY; i <= endY; i++) {
        for(let j = startX; j <= endX; j++) {
            if(this.targetMap.isTileOutOfBounds(j, i)) {
                continue;
            }

            if(this.targetMap.getTile(this.targetLayer, j, i) !== WorldMap.EMPTY_TILE_ID) {
                this.targetMap.setTile(WorldMap.EMPTY_TILE_ID, this.targetLayer, j, i);
                this.targetMap.removeFlag(WorldMap.FLAG.TILE_PLACED_BY_HAND, j, i);
                this.targetMap.removeFlag(WorldMap.FLAG.FORCED_INVERSION, j, i);

                if(this.isAutotiling) {
                    this.targetMap.doAutotiling(gameContext, j, i, 1);
                }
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

            for(let s = 0; s < MAX_SHAPES_PER_TILE; s++) {
                const { allowRandom, shapeID } = shapes[s];
                const layerID = getFormLayer(s);

                if(allowRandom && this.isUsingPermutations) {
                    this.targetMap.setTile(tileManager.getTileShape(shapeID).getRandomFormIndex(), layerID, j, i); 
                } else {
                    this.targetMap.setTile(forms[s], layerID, j, i);
                }
            }

            if(this.isAutotiling) {
                this.targetMap.doAutotiling(gameContext, j, i, 1);
            }
        }
    }
}

MapEditor.prototype.undo = function(gameContext) {
    if(!this.targetMap) {
        return;
    }

    const { actions } = this.activityStack.popLastActivity();

    for(const { layerID, tileX, tileY, previousID } of actions) {
        this.targetMap.setTile(previousID, layerID, tileX, tileY);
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
    return this.brush.mode === Brush.MODE.ERASE;
}

MapEditor.prototype.toggleEraser = function() {
    this.targetLayer = LAYER_TYPE.TILE_TYPE;

    return this.brush.toggleEraser();
}

MapEditor.prototype.setBrush = function(id, name, forms) {
    this.targetLayer = LAYER_TYPE.TILE_TYPE;
    this.brush.copyForms(forms);
    this.brush.enablePaintMode(id, name);
}

MapEditor.prototype.resetBrush = function() {
    this.targetLayer = WorldMap.INVALID_LAYER_ID;
    this.brush.disable();
}

MapEditor.prototype.setTargetMap = function(worldMap) {
    const { layers } = worldMap;

    this.activityStack.clear();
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