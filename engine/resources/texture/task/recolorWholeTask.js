import { ImageResource } from "../imageResource.js";
import { TextureTask } from "./textureTask.js";
import { createImageData, recolorRect } from "../bitmap.js";
/**
 * 
 * @param {ImageResource} source 
 * @param {ImageResource} target 
 */
export const RecolorWholeTask = function(source, target) {
    TextureTask.call(this, source, target);

    this.colorID = 0;
    this.colorMap = {};
}

RecolorWholeTask.prototype = Object.create(TextureTask.prototype);
RecolorWholeTask.prototype.constructor = RecolorWholeTask;

RecolorWholeTask.prototype.onExecute = function() {
    const imageData = createImageData(this.source.bitmap);
    const { data, width, height } = imageData;

    recolorRect(data, width, this.colorMap, 0, 0, width, height);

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