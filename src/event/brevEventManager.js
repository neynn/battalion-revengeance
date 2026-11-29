import { InterruptVTable } from "../action/types/interrupt.js";
import { EVENT_STATE, INTERRUPT_TYPE } from "../enums.js";

export const BrevEventManager = function() {
    this.events = [];
}

BrevEventManager.prototype.exit = function() {
    this.events.length = 0;
}

BrevEventManager.prototype.updateEventTriggers = function(gameContext) {
    const { actionRouter } = gameContext;

    //Multiplayer clients are not allowed to push actions.
    if(actionRouter.isMultiplayerClient()) {
        return;
    }

    //TODO: The interrupt should queue the events actions!
    for(const event of this.events) {
        if(event.isTriggered(gameContext)) {
            actionRouter.pushIntent(gameContext, InterruptVTable.createIntent(INTERRUPT_TYPE.EVENT, event.id));
            event.pushActions(gameContext);
            event.state = EVENT_STATE.COMPLETED;
        }
    }
}

BrevEventManager.prototype.getEvent = function(eventID) {
    for(const event of this.events) {
        if(event.id === eventID) {
            return event;
        }
    }

    return null;
}

BrevEventManager.prototype.isEventCompleted = function(eventID) {
    const event = this.getEvent(eventID);

    if(!event) {
        return false;
    }

    return event.state === EVENT_STATE.COMPLETED;
}

BrevEventManager.prototype.loadCompletedEvents = function(events) {
    for(const eventID of events) {
        const event = this.getEvent(eventID);

        if(event) {
            event.state = EVENT_STATE.COMPLETED;
        }
    }
}

BrevEventManager.prototype.saveCompletedEvents = function() {
    const events = [];

    for(const event of this.events) {
        if(event.state === EVENT_STATE.COMPLETED) {
            events.push(event.id);
        }
    }

    return events;
}