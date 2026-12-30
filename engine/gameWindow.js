import { ContextManager } from "./renderer/contextManager.js";
import { Display } from "./renderer/display.js";
import { UIManager } from "./ui/uiManager.js";

export const GameWindow = function() {
    this.isResizeQueued = false;
    this.screenWidth = screen.width;
    this.screenHeight = screen.height;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.debug = true;

    this.display = new Display(this.screenWidth, this.screenHeight, Display.TYPE.DISPLAY);
    this.display.toDocument();
}

/**
 * 
 * @param {UIManager} uiManager 
 * @param {ContextManager} contextManager 
 */
GameWindow.prototype.update = function(uiManager, contextManager) {
    if(window.innerWidth !== this.width || window.innerHeight !== this.height) {
        this.width = window.innerWidth;
        this.height = window.innerHeight;

        contextManager.onWindowResize(this.width, this.height);
        uiManager.onWindowResize(this.width, this.height);
    }
}
