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

export const MIN_LAYER_DATA_VALUES = new Int32Array(LAYER_DATA_TYPE._COUNT);
export const MAX_LAYER_DATA_VALUES = new Uint32Array(LAYER_DATA_TYPE._COUNT);

MIN_LAYER_DATA_VALUES[LAYER_DATA_TYPE.U0] = 0;
MIN_LAYER_DATA_VALUES[LAYER_DATA_TYPE.U8] = 0;
MIN_LAYER_DATA_VALUES[LAYER_DATA_TYPE.U16] = 0;
MIN_LAYER_DATA_VALUES[LAYER_DATA_TYPE.U32] = 0;
MIN_LAYER_DATA_VALUES[LAYER_DATA_TYPE.S8] = -128;
MIN_LAYER_DATA_VALUES[LAYER_DATA_TYPE.S16] = -32768;
MIN_LAYER_DATA_VALUES[LAYER_DATA_TYPE.S32] = -2147483648;

MAX_LAYER_DATA_VALUES[LAYER_DATA_TYPE.U0] = 0;
MAX_LAYER_DATA_VALUES[LAYER_DATA_TYPE.U8] = 255;
MAX_LAYER_DATA_VALUES[LAYER_DATA_TYPE.U16] = 65535;
MAX_LAYER_DATA_VALUES[LAYER_DATA_TYPE.U32] = 4294967295;
MAX_LAYER_DATA_VALUES[LAYER_DATA_TYPE.S8] = 127;
MAX_LAYER_DATA_VALUES[LAYER_DATA_TYPE.S16] = 32767;
MAX_LAYER_DATA_VALUES[LAYER_DATA_TYPE.S32] = 2147483647;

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