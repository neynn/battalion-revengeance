import { COMMANDER_TYPE } from "../enums.js";
import { TextRegistry } from "../registry/textRegistry.js";

export const DialogueEntry = function() {
    this.narratorID = COMMANDER_TYPE.NONE;
    this.entryID = TextRegistry.NO_ENTRY;
}