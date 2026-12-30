import { PathHandler } from "../pathHandler.js";
import { FontType } from "./fontType.js";

export const FontHandler = function() {
    this.fonts = new Map();
}

FontHandler.prototype.load = function(fontTypes) {
    if(!fontTypes) {
        return;
    }

    for(const fontID in fontTypes) {
        const { directory, source } = fontTypes[fontID];
        const fontType = new FontType(fontID, PathHandler.getPath(directory, source));

        this.fonts.set(fontID, fontType);
    }
}

FontHandler.prototype.loadFont = function(fontID, fontPath) {
    const fontType = this.fonts.get(fontID);

    if(!fontType) {
        return;
    }

    fontType.load();
}