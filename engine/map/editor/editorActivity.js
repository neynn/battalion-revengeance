import { WorldMap } from "../worldMap.js";

export const EditorAction = function() {
    this.layerID = WorldMap.INVALID_LAYER_ID;
    this.tileX = WorldMap.OUT_OF_BOUNDS;
    this.tileY = WorldMap.OUT_OF_BOUNDS;
    this.previousID = WorldMap.EMPTY_TILE_ID;
}

export const EditorActivity = function() {
    this.actions = [];
}

export const EditorActivityStack = function() {
    this.activities = [];
    this.noActivity = new EditorActivity();
}

EditorActivityStack.prototype.popLastActivity = function() {
    if(this.activities.length === 0) {
        return this.noActivity;
    }

    return this.activities.pop();
}

EditorActivityStack.prototype.clear = function() {
    this.activities.length = 0;
}