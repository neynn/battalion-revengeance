import { Action } from "../../../engine/action/action.js";
import { ActionIntent } from "../../../engine/action/actionIntent.js";
import { WorldEvent } from "../../../engine/world/event/worldEvent.js";
import { ACTION_TYPE, INTERRUPT_TYPE } from "../../enums.js";
import { StartTurnVTable } from "./startTurn.js";

const createInterruptIntent = function(type, event) {
    return new ActionIntent(ACTION_TYPE.INTERRUPT, {
        "type": type,
        "event": event
    });
}

const createInterruptData = function() {
    return {
        "type": INTERRUPT_TYPE.NONE,
        "event": WorldEvent.INVALID_ID
    }
}

const fillInterruptPlan = function(gameContext, executionPlan, actionIntent) {
    const { eventRegistry } = gameContext;
    const { event, type } = actionIntent;

    switch(type) {
        case INTERRUPT_TYPE.START_GAME: {
            executionPlan.addNext(StartTurnVTable.createIntent());
            break;
        }
        case INTERRUPT_TYPE.END_GAME: {
            //TODO(neyn): Implement game-end.
            break;
        }
        case INTERRUPT_TYPE.EVENT: {
            const worldEvent = eventRegistry.getEvent(event);

            //Interrupt becomes invalid if the targeted event does not exist!
            if(!worldEvent) {
                return;
            }

            //Creates simulation change intents as action chains.
            for(const simulation of worldEvent.simulation) {
                const intent = simulation.createIntent(gameContext);

                if(intent) {
                    executionPlan.addNext(intent);
                }
            }

            break;
        }
    }
    
    const data = createInterruptData();

    data.type = type;
    data.event = event;

    executionPlan.setData(data);
}

const executeInterrupt = function(gameContext, data) {
    const { teamManager, eventRegistry } = gameContext;
    const { type, event } = data;

    switch(type) {
        case INTERRUPT_TYPE.START_GAME: {
            teamManager.initialize();
            break;
        }
        case INTERRUPT_TYPE.EVENT: {
            //Sets event as completed and checks triggers again to see if an event chains.
            //Simulation chains of the current event will evaluate first regardless.
            eventRegistry.getEvent(event).isCompleted = true;
            eventRegistry.updateEventTriggers(gameContext);
            break;
        }
    }
}

export const InterruptVTable = {
    createIntent: createInterruptIntent,
    createData: createInterruptData,
    fillPlan: fillInterruptPlan,
    execute: executeInterrupt
};

export const InterruptAction = function() {
    Action.call(this);
}

InterruptAction.prototype = Object.create(Action.prototype);
InterruptAction.prototype.constructor = InterruptAction;

InterruptAction.prototype.onStart = function(gameContext, data) {
    const { dialogueHandler, eventRegistry } = gameContext;
    const { type, event } = data;

    switch(type) {
        case INTERRUPT_TYPE.EVENT: {
            const { effects } = eventRegistry.getEvent(event);

            for(const effect of effects) {
                effect.setup(gameContext);
            }

            break;
        }
        case INTERRUPT_TYPE.START_GAME: {
            dialogueHandler.playPrelogue(gameContext);
            break;
        }
    }

}

InterruptAction.prototype.isFinished = function(gameContext, executionPlan) {
    const { dialogueHandler, eventRegistry } = gameContext;
    const { data } = executionPlan;
    const { type, event } = data;
    let isFinished = false;

    switch(type) {
        case INTERRUPT_TYPE.EVENT: {
            const { effects } = eventRegistry.getEvent(event);
            let allFinished = true;

            for(const effect of effects) {
                effect.loop(gameContext);

                if(!effect.isFinished(gameContext)) {
                    allFinished = false;
                    break;
                }
            }

            isFinished = allFinished;
            break;
        }
        case INTERRUPT_TYPE.START_GAME: {
            isFinished = !dialogueHandler.hasDialogue();
            break;
        }
        default: {
            isFinished = true;
            break;
        }
    }

    return isFinished;
}