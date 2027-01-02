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
    const copyWidth = Math.min(newWidth, oldWidth);
    const copyHeight = Math.min(newHeight, oldHeight);

    for(let y = 0; y < copyHeight; ++y) {
        let newIndex = y * newWidth;
        let oldIndex = y * oldWidth;

        for(let x = 0; x < copyWidth; ++x) {
            newBuffer[newIndex] = oldBuffer[oldIndex];
            newIndex++;
            oldIndex++;
        }
    }
}

export const copy_layer_buffer_3D_interleaved = function( oldBuffer, newBuffer, oldWidth, oldHeight, oldDepth, newWidth, newHeight, newDepth) {
    const copyWidth = Math.min(oldWidth, newWidth);
    const copyHeight = Math.min(oldHeight, newHeight);
    const copyDepth = Math.min(oldDepth, newDepth);

    for(let y = 0; y < copyHeight; ++y) {
        for(let x = 0; x < copyWidth; ++x) {
            let oldIndex = (y * oldWidth + x) * oldDepth;
            let newIndex = (y * newWidth + x) * newDepth;

            for(let z = 0; z < copyDepth; ++z) {
                newBuffer[newIndex] = oldBuffer[oldIndex];
                newIndex++;
                oldIndex++;
            }
        }
    }
}

export const copy_layer_buffer_3D = function(oldBuffer, newBuffer, oldWidth, oldHeight, oldDepth, newWidth, newHeight, newDepth) {
    const copyWidth = Math.min(newWidth, oldWidth);
    const copyHeight = Math.min(newHeight, oldHeight);
    const copyDepth = Math.min(newDepth, oldDepth);

    for(let z = 0; z < copyDepth; ++z) {
        let newSpan = z * newWidth * newHeight;
        let oldSpan = z * oldWidth * oldHeight;

        for(let y = 0; y < copyHeight; ++y) {
            let newIndex = newSpan + y * newWidth;
            let oldIndex = oldSpan + y * oldWidth;

            for(let x = 0; x < copyWidth; ++x) {
                newBuffer[newIndex] = oldBuffer[oldIndex];
                newIndex++;
                oldIndex++;
            }
        } 
    } 
}