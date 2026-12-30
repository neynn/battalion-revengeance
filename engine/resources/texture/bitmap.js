export const recolorRect = function(buffer, bufferWidth, colorMap, frameX, frameY, frameW, frameH) {
    let rowStart = frameY * bufferWidth + frameX;
    let index = 0;

    for(let i = 0; i < frameH; i++) {
        index = rowStart * 4;

        for(let j = 0; j < frameW; j++) {
            const r = buffer[index];
            const g = buffer[index + 1];
            const b = buffer[index + 2];
            
            const colorKey = (r << 16) | (g << 8) | b;
            const mappedColor = colorMap[colorKey];

            if(mappedColor) {
                const [nr, ng, nb] = mappedColor;

                buffer[index] = nr;
                buffer[index + 1] = ng;
                buffer[index + 2] = nb;
            }

            index += 4;
        }

        rowStart += bufferWidth;
    }
}

export const createImageData = function(bitmap) {
    const { width, height } = bitmap;
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");

    context.imageSmoothingEnabled = false;
    context.drawImage(bitmap, 0, 0);

    const imageData = context.getImageData(0, 0, width, height);

    return imageData;
}

export const createEmptyImageData = function(width, height, bitmap, copyX, copyY) {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");

    context.imageSmoothingEnabled = false;
    context.drawImage(
        bitmap, 
        copyX, copyY, width, height,
        0, 0, width, height
    );

    const imageData = context.getImageData(0, 0, width, height);

    return imageData;
}

export const requestBitmap = function(path) {
    return fetch(path)
    .then((response) => {
        if(response.ok) {
            return response.blob();
        }

        return Promise.reject("File could not be fetched!");
    })
    .then((blob) => createImageBitmap(blob))
    .then((bitmap) => Promise.resolve(bitmap))
    .catch((error) => Promise.reject(error));
}