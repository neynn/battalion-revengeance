import { ImageResource } from "../imageResource.js";

/**
 * 
 * @param {ImageResource} source 
 * @param {ImageResource} target 
 */
export const TextureTask = function(source, target) {
    this.source = source;
    this.target = target;
    this.state = TextureTask.STATE.NOT_STARTED;
}

TextureTask.STATE = {
    NOT_STARTED: 0,
    RUNNING: 1,
    FINISHED: 2
};

TextureTask.prototype.onExecute = function() {
    this.state = TextureTask.STATE.FINISHED;
}

TextureTask.prototype.run = function() {
    if(this.state === TextureTask.STATE.NOT_STARTED) {
        if(this.source.state === ImageResource.STATE.LOADED) {
            this.state = TextureTask.STATE.RUNNING;
            this.onExecute();
        }
    }
}

TextureTask.prototype.isFinished = function() {
    return this.state === TextureTask.STATE.FINISHED || this.target.state === ImageResource.STATE.LOADED;
}