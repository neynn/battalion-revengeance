import { FIXED_DELTA_TIME } from "../../../engine/engine_constants.js";
import { EffectComponent } from "../../../engine/world/event/effectComponent.js";

export const PauseComponent = function({ timeSeconds }) {
    EffectComponent.call(this);

    this.timeSeconds = timeSeconds;
    this.timeCount = 0;
}

PauseComponent.prototype = Object.create(EffectComponent.prototype);
PauseComponent.prototype.constructor = PauseComponent;

PauseComponent.prototype.loop = function(gameContext) {
    this.timeCount += FIXED_DELTA_TIME;
}

PauseComponent.prototype.isFinished = function(gameContext) {
    return this.timeCount >= this.timeSeconds;
}