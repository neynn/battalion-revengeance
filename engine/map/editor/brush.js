import { MAX_SHAPES_PER_TILE } from "../../engine_constants.js";
import { WorldMap } from "../worldMap.js";

export const Brush = function() {
    this.id = WorldMap.EMPTY_TILE_ID;
    this.forms = new Uint8Array(MAX_SHAPES_PER_TILE);
    this.name = "";
    this.previousID = WorldMap.EMPTY_TILE_ID;
    this.previousName = "";
    this.previousMode = Brush.MODE.NONE;
    this.width = 0;
    this.height = 0;
    this.mode = Brush.MODE.NONE;
}

Brush.MODE = {
    NONE: 0,
    PAINT: 1,
    ERASE: 2
};

Brush.prototype.setSize = function(width, height) {
    this.width = width;
    this.height = height;
}

Brush.prototype.copyForms = function(forms) {
    for(let i = 0; i < MAX_SHAPES_PER_TILE; i++) {
        this.forms[i] = forms[i];
    }
}

Brush.prototype.recordPrevious = function() {
    this.previousID = this.id;
    this.previousName = this.name;
    this.previousMode = this.mode;
}

Brush.prototype.applyPrevious = function() {
    this.id = this.previousID;
    this.name = this.previousName;
    this.mode = this.previousMode;
}

Brush.prototype.toggleEraser = function() {
    switch(this.mode) {
        case Brush.MODE.NONE: 
        case Brush.MODE.PAINT: {
            this.recordPrevious();
            this.enableEraser();
            break;  
        }
        case Brush.MODE.ERASE: {
            this.applyPrevious();
            break;
        }
    }

    return this.mode === Brush.MODE.ERASE;
}

Brush.prototype.enableEraser = function() {
    this.name = "ERASER";
    this.id = WorldMap.EMPTY_TILE_ID;
    this.mode = Brush.MODE.ERASE;
}

Brush.prototype.disable = function() {
    this.forms.fill(0);
    this.mode = Brush.MODE.NONE;
}

Brush.prototype.enablePaintMode = function(id, name) {
    this.id = id;
    this.name = name;
    this.mode = Brush.MODE.PAINT;
}