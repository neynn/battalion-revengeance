import { ImageResource } from "../imageResource.js";
import { TextureTask } from "./textureTask.js";
import { createImageData, recolorRect } from "../bitmap.js";
import { TextureRegistry } from "../textureRegistry.js";
/**
 * 
 * @param {ImageResource} source 
 * @param {ImageResource} target 
 */
export const RecolorRegionTask = function(source, target) {
    TextureTask.call(this, source, target);

    this.texture = TextureRegistry.EMPTY_TEXTURE;
    this.colorID = 0;
    this.colorMap = {};
}

RecolorRegionTask.prototype = Object.create(TextureTask.prototype);
RecolorRegionTask.prototype.constructor = RecolorRegionTask;

RecolorRegionTask.prototype.onExecute = function() {    
    if(this.texture.getID() === TextureRegistry.INVALID_ID || this.texture.regions.length === 0) {
        this.state = TextureTask.STATE.FINISHED;
        return;
    }

    const imageData = createImageData(this.source.bitmap);
    const { data, width } = imageData;

    for(let i = 0; i < this.texture.regions.length; i++) {
        const { x, y, w, h } = this.texture.regions[i];

        recolorRect(data, width, this.colorMap, x, y, w, h);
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