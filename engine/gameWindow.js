import { Display } from "./renderer/display.js";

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

GameWindow.prototype.update = function(gameContext) {
    if(window.innerWidth !== this.width || window.innerHeight !== this.height) {
        const { uiManager, contextManager } = gameContext;

        this.width = window.innerWidth;
        this.height = window.innerHeight;

        contextManager.onWindowResize(this.width, this.height);
        uiManager.onWindowResize(this.width, this.height);
    }
}
