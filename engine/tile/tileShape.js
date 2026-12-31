import { MAX_FORMS_PER_SHAPE } from "../engine_constants.js";
import { Autotiler } from "./autotiler.js";

export const TileShape = function(id) {
    this.id = id;
    this.forms = [];
    this.autoType = Autotiler.TYPE.NONE;
    this.autoTags = 0;
    this.reactiveAutoTags = 0;
}

TileShape.prototype.autoReactsTo = function(shape) {
    return (this.reactiveAutoTags & shape.autoTags) !== 0;
}

TileShape.prototype.setForm = function(index, value) {
    if(index < 0 || index >= this.forms.length) {
        return;
    }

    this.forms[index] = value;
}

TileShape.prototype.getRandomFormIndex = function() {
    return Math.floor(Math.random() * this.forms.length);
}

TileShape.prototype.getForm = function(formID) {
    if(formID < 0 || formID >= this.forms.length) {
        return 0;
    }

    return this.forms[formID];
}

TileShape.prototype.addForm = function(animationID) {
    if(this.forms.length >= MAX_FORMS_PER_SHAPE) {
        console.warn("TileShape has too many forms!");
        return;
    }

    this.forms.push(animationID);
}