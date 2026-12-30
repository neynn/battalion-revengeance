import { createEmptyImageData } from "../bitmap.js";
import { ImageResource } from "../imageResource.js";
import { TextureRegion } from "../textureRegion.js";
import { TextureTask } from "./textureTask.js";

/**
 * 
 * @param {ImageResource} source 
 * @param {ImageResource} target 
 */
export const ShadeTask = function(source, target) {
    TextureTask.call(this, source, target);

    this.targetRegion = new TextureRegion(0, 0, 0, 0);
}

ShadeTask.prototype = Object.create(TextureTask.prototype);
ShadeTask.prototype.constructor = ShadeTask;

ShadeTask.prototype.onExecute = function() {
    if(this.targetRegion.isEmpty()) {
        this.state = TextureTask.STATE.FINISHED;
        return;
    }

    const { x, y, w, h } = this.targetRegion; 
    const imageData = createEmptyImageData(w, h, this.source.bitmap, x, y);
    const buffer = imageData.data;

    for(let i = 0; i < h; i++) {
        for(let j = 0; j < w; j++) {
            const index = (i * w + j) * 4;
            const r = buffer[index];
            const g = buffer[index + 1];
            const b = buffer[index + 2];
            const color = (r << 16) | (g << 8) | b;

            if(color !== 0) {
                buffer[index] = 0;
                buffer[index + 1] = 0;
                buffer[index + 2] = 0;
                buffer[index + 3] = 127;
            }
        }
    }

    createImageBitmap(imageData)
    .then(bitmap => {
        this.target.setData(bitmap);
        this.state = TextureTask.STATE.FINISHED;
    })
    .catch(error => {
        this.target.clear();
        this.state = TextureTask.STATE.FINISHED;
    });
}

ShadeTask.prototype.copyRegion = function(textureRegion) {
    this.targetRegion.copy(textureRegion);
}