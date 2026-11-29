import { EVENT_STATE } from "../enums.js";

export const BrevEvent = function(id) {
    this.id = id;
    this.triggers = [];
    this.simulation = [];
    this.effects = [];
    this.state = EVENT_STATE.ACTIVE;
}

BrevEvent.prototype.pushActions = function(gameContext) {
    for(const action of this.simulation) {
        action.execute(gameContext);
    }
}

BrevEvent.prototype.addEffect = function(effect) {
    this.effects.push(effect);
}

BrevEvent.prototype.addSimulation = function(simulation) {
    this.simulation.push(simulation);
}

BrevEvent.prototype.isTriggered = function(gameContext) {
    if(this.state === EVENT_STATE.COMPLETED || this.triggers.length === 0) {
        return false;
    }

    let isTriggered = true;

    for(const trigger of this.triggers) {
        if(!trigger.isCompleted(gameContext)) {
            isTriggered = false;
            break;
        }
    }

    return isTriggered;
}