import { createObjectiveSnapshot } from "../../snapshot/teamSnapshot.js";

export const Objective = function(DEBUG_NAME) {
    this.DEBUG_NAME = DEBUG_NAME;
    this.id = Objective.INVALID_ID;
    this.status = Objective.STATUS.ACTIVE;
    this.modifiers = [];
}

Objective.INVALID_ID = -1;

Objective.STATUS = {
    IDLE: 0,
    ACTIVE: 1,
    SUCCESS: 2,
    FAILURE: 3
};

Objective.prototype.save = function() {
    const snapshot = createObjectiveSnapshot();

    snapshot.id = this.id;
    snapshot.status = this.status;

    return snapshot;
}

Objective.prototype.load = function(data) {
    this.status = data.status;
} 

Objective.prototype.addModifier = function(modifier) {
    this.modifiers.push(modifier);
}

Objective.prototype.fail = function() {
    this.status = Objective.STATUS.FAILURE;
}

Objective.prototype.succeed = function() {
    this.status = Objective.STATUS.SUCCESS;
}

Objective.prototype.onEntityDeath = function(entity) {}
Objective.prototype.onTurnEnd = function(gameContext, turn, teamID) {} 