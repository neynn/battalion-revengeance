import { copy_layer_buffer_2D, create_layer_buffer, LAYER_DATA_TYPE, MAX_LAYER_DATA_VALUES, MIN_LAYER_DATA_VALUES } from "./layerData.js";

export const DenseLayer = function(type, size) {
    this.type = type;
    this.buffer = create_layer_buffer(type, size);
    this.defaultValue = 0;
}

DenseLayer.prototype.clear = function() {
    this.buffer.fill(0);
}

DenseLayer.prototype.fill = function(id) {
    if(typeof id !== "number" || id < MIN_LAYER_DATA_VALUES[this.type] || id > MAX_LAYER_DATA_VALUES[this.type]) {
        return;
    }

    this.buffer.fill(id);
    this.defaultValue = id;
}

DenseLayer.prototype.replaceZero = function(id) {
    if(typeof id !== "number" || id < MIN_LAYER_DATA_VALUES[this.type] || id > MAX_LAYER_DATA_VALUES[this.type]) {
        return;
    }

    for(let i = 0; i < this.buffer.length; i++) {
        if(this.buffer[i] === 0) {
            this.buffer[i] = id;
        }
    }
}

DenseLayer.prototype.resize = function(oldWidth, oldHeight, newWidth, newHeight) {
    if(this.type === LAYER_DATA_TYPE.U0) {
        return;
    }

    const fill = this.defaultValue;
    const layerSize = newWidth * newHeight;
    const newBuffer = create_layer_buffer(this.type, layerSize);

    if(fill !== 0) {
        for(let i = 0; i < layerSize; ++i) {
            newBuffer[i] = fill;
        }
    }

    copy_layer_buffer_2D(this.buffer, newBuffer, oldWidth, oldHeight, newWidth, newHeight);

    this.buffer = newBuffer;
}

DenseLayer.prototype.decode = function(data, width, begin) {
    let i = 0;
    let index = 0;
    const MAX_INDEX = this.buffer.length;
    
    while(index < MAX_INDEX && i < width) {
        const typeID = data[begin + i++];
        const typeCount = data[begin + i++];
        const copies = (typeCount < MAX_INDEX - index) ? typeCount : MAX_INDEX - index;

        for(let j = 0; j < copies; ++j) {
            this.buffer[index++] = typeID;
        }
    }
}

DenseLayer.prototype.encode = function() {
    if(this.buffer.length === 0) {
        return [];
    }

    let typeIndex = 0;
    let countIndex = 1;
    const encodedLayer = [this.buffer[0], 1];
    const bufferLength = this.buffer.length;

    for(let i = 1; i < bufferLength; ++i) {
        const currentID = this.buffer[i];

        if(currentID === encodedLayer[typeIndex]) {
            ++encodedLayer[countIndex];
        } else {
            encodedLayer.push(currentID);
            encodedLayer.push(1);
            typeIndex += 2;
            countIndex += 2;
        }
    }

    return encodedLayer;
}

DenseLayer.prototype.getItem = function(index) {
    if(index >= 0 && index < this.buffer.length) {
        return this.buffer[index];
    }

    return -1;
}

DenseLayer.prototype.setItem = function(item, index) {
    if(index >= 0 && index < this.buffer.length) {
        if(item >= MIN_LAYER_DATA_VALUES[this.type] && item <= MAX_LAYER_DATA_VALUES[this.type]) {
            this.buffer[index] = item;
        }
    }
}

DenseLayer.prototype.clearItem = function(index) {
    if(index >= 0 && index < this.buffer.length) {
        this.buffer[index] = 0;
    }
}