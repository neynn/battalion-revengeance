import { EVENT_TRIGGER_TYPE } from "../enums.js";

export const BrevEventTrigger = function() {
    this.type = EVENT_TRIGGER_TYPE.NONE;
    this.value = -1;
    this.isDone = false;
}

BrevEventTrigger.prototype.isCompleted = function(gameContext) {
    if(this.isDone) {
        return true;
    }

    const { teamManager, eventRegistry } = gameContext;
    const { turn, round } = teamManager;

    switch(this.type) {
        case EVENT_TRIGGER_TYPE.NONE: {
            this.isDone = true;
            break;
        }
        case EVENT_TRIGGER_TYPE.TURN: {
            this.isDone = turn >= this.value;
            break;
        }
        case EVENT_TRIGGER_TYPE.ROUND: {
            this.isDone = round >= this.value;
            break;
        }
        case EVENT_TRIGGER_TYPE.OBJECTIVE_CLEAR: {
            break;
        }
        case EVENT_TRIGGER_TYPE.OBJECTIVE_FAIL: {
            break;
        }
        case EVENT_TRIGGER_TYPE.EVENT_COMPLETED: {
            this.isDone = eventRegistry.isEventCompleted(this.value);
            break;
        }
        default: {
            console.error("Unsupported trigger!");
            break;
        }
    }

    return this.isDone;
}