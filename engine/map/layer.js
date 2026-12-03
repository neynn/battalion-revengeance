export const LAYER_DATA_TYPE = {
    U0: 0,
    U8: 1,
    U16: 2,
    U32: 3,
    S8: 4,
    S16: 5,
    S32: 6,
    _COUNT: 7
};

const MIN_DATA_VALUES = new Int32Array(LAYER_DATA_TYPE._COUNT);
const MAX_DATA_VALUES = new Uint32Array(LAYER_DATA_TYPE._COUNT);

MIN_DATA_VALUES[LAYER_DATA_TYPE.U0] = 0;
MIN_DATA_VALUES[LAYER_DATA_TYPE.U8] = 0;
MIN_DATA_VALUES[LAYER_DATA_TYPE.U16] = 0;
MIN_DATA_VALUES[LAYER_DATA_TYPE.U32] = 0;
MIN_DATA_VALUES[LAYER_DATA_TYPE.S8] = -128;
MIN_DATA_VALUES[LAYER_DATA_TYPE.S16] = -32768;
MIN_DATA_VALUES[LAYER_DATA_TYPE.S32] = -2147483648;

MAX_DATA_VALUES[LAYER_DATA_TYPE.U0] = 0;
MAX_DATA_VALUES[LAYER_DATA_TYPE.U8] = 255;
MAX_DATA_VALUES[LAYER_DATA_TYPE.U16] = 65535;
MAX_DATA_VALUES[LAYER_DATA_TYPE.U32] = 4294967295;
MAX_DATA_VALUES[LAYER_DATA_TYPE.S8] = 127;
MAX_DATA_VALUES[LAYER_DATA_TYPE.S16] = 32767;
MAX_DATA_VALUES[LAYER_DATA_TYPE.S32] = 2147483647;

export const create_layer_buffer = function(type, size) {
    switch(type) {
        case LAYER_DATA_TYPE.U0: return new Uint8Array(size);
        case LAYER_DATA_TYPE.U8: return new Uint8Array(size);
        case LAYER_DATA_TYPE.U16: return new Uint16Array(size);
        case LAYER_DATA_TYPE.U32: return new Uint32Array(size);
        case LAYER_DATA_TYPE.S8: return new Int8Array(size);
        case LAYER_DATA_TYPE.S16: return new Int16Array(size);
        case LAYER_DATA_TYPE.S32: return new Int32Array(size);
        default: return new Uint8Array(size);
    }
}

export const copy_layer_buffer_2D = function(oldBuffer, newBuffer, oldWidth, oldHeight, newWidth, newHeight) {
    const copyWidth = newWidth < oldWidth ? newWidth : oldWidth;
    const copyHeight = newHeight < oldHeight ? newHeight : oldHeight;

    for(let i = 0; i < copyHeight; ++i) {
        const newRow = i * newWidth;
        const oldRow = i * oldWidth;

        for(let j = 0; j < copyWidth; ++j) {
            const newIndex = newRow + j;
            const oldIndex = oldRow + j;

            newBuffer[newIndex] = oldBuffer[oldIndex];
        }
    }
}

export const Layer = function(type, size) {
    this.type = type;
    this.buffer = create_layer_buffer(type, size);
    this.defaultValue = 0;
}

Layer.prototype.clear = function() {
    this.buffer.fill(0);
}

Layer.prototype.fill = function(id) {
    if(typeof id !== "number" || id < MIN_DATA_VALUES[this.type] || id > MAX_DATA_VALUES[this.type]) {
        return;
    }

    this.buffer.fill(id);
    this.defaultValue = id;
}

Layer.prototype.resize = function(oldWidth, oldHeight, newWidth, newHeight) {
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

Layer.prototype.decode = function(data, width, begin) {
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

Layer.prototype.encode = function() {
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

Layer.prototype.getItem = function(index) {
    if(index >= 0 && index < this.buffer.length) {
        return this.buffer[index];
    }

    return -1;
}

Layer.prototype.setItem = function(item, index) {
    if(index >= 0 && index < this.buffer.length) {
        if(item >= MIN_DATA_VALUES[this.type] && item <= MAX_DATA_VALUES[this.type]) {
            this.buffer[index] = item;
        }
    }
}

Layer.prototype.clearItem = function(index) {
    if(index >= 0 && index < this.buffer.length) {
        this.buffer[index] = 0;
    }
}