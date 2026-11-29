export const WorldEvent = function(id) {
    this.id = id;
    this.triggers = [];
    this.simulation = [];
    this.effects = [];
    this.isCompleted = false;
    this.wasTriggered = false;
}

WorldEvent.INVALID_ID = -1;

WorldEvent.prototype.pushActions = function(gameContext) {
    for(const action of this.simulation) {
        action.execute(gameContext);
    }
}

WorldEvent.prototype.addEffect = function(effect) {
    this.effects.push(effect);
}

WorldEvent.prototype.addSimulation = function(simulation) {
    this.simulation.push(simulation);
}

WorldEvent.prototype.isTriggered = function(gameContext) {
    if(this.wasTriggered || this.triggers.length === 0) {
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