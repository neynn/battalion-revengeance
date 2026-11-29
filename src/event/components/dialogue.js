import { EffectComponent } from "../../../engine/world/event/effectComponent.js";
import { COMMANDER_TYPE } from "../../enums.js";

export const DialogueComponent = function({ dialogue }) {
    EffectComponent.call(this);

    this.dialogue = dialogue;
    this.hasStarted = false;
}

DialogueComponent.prototype = Object.create(EffectComponent.prototype);
DialogueComponent.prototype.constructor = DialogueComponent;

DialogueComponent.prototype.loop = function(gameContext) {
    const { dialogueHandler } = gameContext;

    //Dialogues do not begin immediately.
    //This means that dialogues CAN be blocked and multiple can be chained for one event.
    if(!this.hasStarted) {
        dialogueHandler.playCustomDialogue(gameContext, this.dialogue);

        this.hasStarted = true;
    }
}

DialogueComponent.prototype.isFinished = function(gameContext) {
    const { dialogueHandler } = gameContext;

    return !dialogueHandler.hasDialogue();
}