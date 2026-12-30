import { TextureRegistry } from "../engine/resources/texture/textureRegistry.js";
import { ImageResource } from "../engine/resources/texture/imageResource.js";
import { RecolorRegionTask } from "../engine/resources/texture/task/recolorRegionTask.js";
import { ShadeTask } from "../engine/resources/texture/task/shadeTask.js";

/**
 * 
 * @param {TextureRegistry} textureRegistry 
 */
export const TextureLoader = function(textureRegistry) {
    this.textureRegistry = textureRegistry;
    this.tasks = [];
    this.totalTasks = 0;
}

TextureLoader.prototype.exit = function() {
    this.tasks.length = 0;
    this.totalTasks = 0;
}

TextureLoader.prototype.isDone = function() {
    return this.tasks.length === 0;
}

TextureLoader.prototype.getCompletedTasks = function() {
    return this.totalTasks - this.tasks.length;
}

TextureLoader.prototype.update = function() {
    //TODO(neyn): Create a proper task counter!
    for(let i = 0; i < 3 && this.tasks.length !== 0; i++) {
        const task = this.tasks[0];

        task.run();

        if(task.isFinished()) {
            this.tasks[0] = this.tasks[this.tasks.length - 1];
            this.tasks.pop();
        }
    }
}

TextureLoader.prototype.addShadeTask = function(textureID, textureRegion, target) {
    const texture = this.textureRegistry.getTexture(textureID);

    if(!texture) {
        return;
    }

    if(target.state !== ImageResource.STATE.EMPTY) {
        return;
    }

    const source = texture.getImage();

    if(source.state === ImageResource.STATE.EMPTY) {
        this.textureRegistry.loadTexture(textureID);
    }

    target.state = ImageResource.STATE.LOADING;

    const task = new ShadeTask(source, target);

    task.copyRegion(textureRegion);

    this.tasks.push(task);
    this.totalTasks++;
}

TextureLoader.prototype.addRecolorTask = function(textureID, colorID, colorMap) {
    const texture = this.textureRegistry.getTexture(textureID);

    if(!texture) {
        return;
    }

    const source = texture.getImage();
    const target = texture.getOrCreateImageVariant(colorID);

    if(target.state === ImageResource.STATE.EMPTY) {
        if(source.state === ImageResource.STATE.EMPTY) {
            this.textureRegistry.loadTexture(textureID);
        }

        const task = new RecolorRegionTask(source, target);

        task.texture = texture;
        task.colorID = colorID;
        task.colorMap = colorMap;

        target.state = ImageResource.STATE.LOADING;

        this.tasks.push(task);
        this.totalTasks++;
    }
}