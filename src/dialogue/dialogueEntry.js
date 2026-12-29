import { COMMANDER_TYPE } from "../enums.js";
import { TextRegistry } from "../registry/textRegistry.js";

export const DialogueEntry = function() {
    this.narrator = COMMANDER_TYPE.NONE;
    this.text = TextRegistry.INVALID_ID;
    this.voice = null;
}