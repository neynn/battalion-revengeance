import { create_layer_buffer, MAX_LAYER_DATA_VALUES, MIN_LAYER_DATA_VALUES } from "./layerData.js";

export const SparseLayer = function(type, maxCount = 0) {
    this.type = type;
    this.buffer = create_layer_buffer(type, maxCount * SparseLayer.ELEMENT_COUNT);
    this.maxCount = maxCount;
    this.count = 0;
}

SparseLayer.ELEMENT_COUNT = 4;

SparseLayer.prototype.add = function(shapeID, formID, x, y) {
    if(this.count >= this.maxCount) {
        console.error(`SparseLayer is full! [count:${this.count}, maxCount:${this.maxCount}]`);
        return;
    }

    if(
        shapeID < MIN_LAYER_DATA_VALUES[this.type]
        || shapeID > MAX_LAYER_DATA_VALUES[this.type]
        || formID < MIN_LAYER_DATA_VALUES[this.type]
        || formID > MAX_LAYER_DATA_VALUES[this.type]
        || x < MIN_LAYER_DATA_VALUES[this.type]
        || x > MAX_LAYER_DATA_VALUES[this.type]
        || y < MIN_LAYER_DATA_VALUES[this.type] 
        || y > MAX_LAYER_DATA_VALUES[this.type]
    ) {
        console.error(`Layer data is invalid! [shapeID:${shapeID}, formID: ${formID}, x:${x}, y:${y}]`);
        return;
    }

    const index = this.count * SparseLayer.ELEMENT_COUNT;

    this.buffer[index] = shapeID;
    this.buffer[index + 1] = formID;
    this.buffer[index + 2] = x;
    this.buffer[index + 3] = y;
    this.count++;
}

SparseLayer.prototype.clear = function() {
    this.count = 0;
}