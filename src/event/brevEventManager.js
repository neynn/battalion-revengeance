import { InterruptVTable } from "../action/types/interrupt.js";
import { INTERRUPT_TYPE } from "../enums.js";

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
            event.isCompleted = true;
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

    return event.isCompleted;
}

BrevEventManager.prototype.loadCompletedEvents = function(events) {
    for(const eventID of events) {
        const event = this.getEvent(eventID);

        if(event) {
            event.isCompleted = true;
        }
    }
}

BrevEventManager.prototype.saveCompletedEvents = function() {
    const events = [];

    for(const event of this.events) {
        if(event.isCompleted) {
            events.push(event.id);
        }
    }

    return events;
}