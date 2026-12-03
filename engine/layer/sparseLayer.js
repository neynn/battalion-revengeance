import { create_layer_buffer, MAX_LAYER_DATA_VALUES, MIN_LAYER_DATA_VALUES } from "./layerData.js";

export const SparseLayer = function(type, maxCount = 0) {
    this.type = type;
    this.buffer = create_layer_buffer(type, maxCount * 3);
    this.maxCount = maxCount;
    this.count = 0;
}

SparseLayer.prototype.add = function(id, x, y) {
    if(this.count >= this.maxCount) {
        console.error(`SparseLayer is full! [count:${this.count}, maxCount:${this.maxCount}]`);
        return;
    }

    if(
        id < MIN_LAYER_DATA_VALUES[this.type]
        || id > MAX_LAYER_DATA_VALUES[this.type]
        || x < MIN_LAYER_DATA_VALUES[this.type]
        || x > MAX_LAYER_DATA_VALUES[this.type]
        || y < MIN_LAYER_DATA_VALUES[this.type] 
        || y > MAX_LAYER_DATA_VALUES[this.type]
    ) {
        console.error(`Layer data is invalid! [id:${id}, x:${x}, y:${y}]`);
        return;
    }

    const index = this.count * 3;

    this.buffer[index] = id;
    this.buffer[index + 1] = x;
    this.buffer[index + 2] = y;
    this.count++;
}

SparseLayer.prototype.clear = function() {
    this.count = 0;
}