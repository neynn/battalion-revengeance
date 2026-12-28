import { EventEmitter } from "../../events/eventEmitter.js";
import { isRectangleRectangleIntersect } from "../../math/math.js";
import { MOUSE_BUTTON, SCROLL_DIRECTION } from "../input_constants.js";
import { MouseClickEvent } from "./events/click.js";
import { MouseDownEvent } from "./events/down.js";
import { MouseDragEvent } from "./events/drag.js";
import { MouseScrollEvent } from "./events/scroll.js";
import { MouseUpEvent } from "./events/up.js";
import { MouseButton } from "./mouseButton.js";

const addEventHandler = function(type, onEvent) {
    document.addEventListener(type, (event) => {
        event.preventDefault();
        onEvent(event);
    }, { passive: false });
}

export const Cursor = function() {
    this.positionX = 0;
    this.positionY = 0;
    this.radius = 0;
    this.isPointerLocked = false;
    this.buttons = [];

    for(let i = 0; i < MOUSE_BUTTON._COUNT; i++) {
        this.buttons[i] = new MouseButton();
    }

    addEventHandler("mousedown", event => this.eventMouseDown(event));
    addEventHandler("mouseup", event => this.eventMouseUp(event));
    addEventHandler("mousemove", event => this.eventMouseMove(event)); 
    addEventHandler("wheel", event => this.eventMouseScroll(event));
    addEventHandler("contextmenu", event => event);

    this.events = new EventEmitter();
    this.events.register(Cursor.EVENT.BUTTON_UP);
    this.events.register(Cursor.EVENT.BUTTON_DOWN);
    this.events.register(Cursor.EVENT.BUTTON_CLICK);
    this.events.register(Cursor.EVENT.DRAG);
    this.events.register(Cursor.EVENT.SCROLL);

    this.dragEvent = new MouseDragEvent();
    this.clickEvent = new MouseClickEvent();
    this.downEvent = new MouseDownEvent();
    this.upEvent = new MouseUpEvent();
    this.scrollEvent = new MouseScrollEvent();
}

Cursor.EVENT = {
    BUTTON_UP: "BUTTON_UP",
    BUTTON_DOWN: "BUTTON_DOWN",
    BUTTON_CLICK: "BUTTON_CLICK",
    DRAG: "DRAG",
    SCROLL: "SCROLL"
};

Cursor.prototype.update = function(router) {
    for(let i = 0; i < MOUSE_BUTTON._COUNT; i++) {
        const button = this.buttons[i];
        const clicks = button.update();

        if(button.flags & MouseButton.FLAG.DOWN) {
            this.downEvent.update(i, this.positionX, this.positionY, this.radius);
            this.events.emit(Cursor.EVENT.BUTTON_DOWN, this.downEvent);
        }

        if(button.flags & MouseButton.FLAG.UP) {
            this.upEvent.update(i, this.positionX, this.positionY, this.radius);
            this.events.emit(Cursor.EVENT.BUTTON_UP, this.upEvent);
        }

        for(let j = 0; j < clicks; j++) {
            this.clickEvent.update(i, this.positionX, this.positionY, this.radius);
            this.events.emit(Cursor.EVENT.BUTTON_CLICK, this.clickEvent);
        }
    }
}

Cursor.prototype.getDragEvent = function(buttonID) {
    if(buttonID < 0 || buttonID >= MOUSE_BUTTON._COUNT) {
        this.dragEvent.update(MOUSE_BUTTON._INVALID, 0, 0);
    } else {
        const { frameDeltaX, frameDeltaY } = this.buttons[buttonID];

        this.dragEvent.update(buttonID, frameDeltaX, frameDeltaY);
    }

    return this.dragEvent;
}

Cursor.prototype.collidesRect = function(screenX, screenY, width, height) {
    return isRectangleRectangleIntersect(
        this.positionX, this.positionY, this.radius, this.radius,
        screenX, screenY, width, height
    );
}

Cursor.prototype.isButtonClicked = function(buttonID) {
    if(buttonID < 0 || buttonID >= MOUSE_BUTTON._COUNT) {
        return false;
    }

    return this.buttons[buttonID].clicks > 0;
}

Cursor.prototype.isButtonPressed = function(buttonID) {
    if(buttonID < 0 || buttonID >= MOUSE_BUTTON._COUNT) {
        return false;
    }

    return (this.buttons[buttonID].flags & MouseButton.FLAG.DOWN) !== 0;
}

Cursor.prototype.isButtonReleased = function(buttonID) {
    if(buttonID < 0 || buttonID >= MOUSE_BUTTON._COUNT) {
        return false;
    }

    return (this.buttons[buttonID].flags & MouseButton.FLAG.UP) !== 0;
}

Cursor.prototype.isButtonHeld = function(buttonID) {
    if(buttonID < 0 || buttonID >= MOUSE_BUTTON._COUNT) {
        return false;
    }

    return this.buttons[buttonID].downImpulses > 0;
}

Cursor.prototype.getFlags = function(button) {
    if(button < 0 || button >= MOUSE_BUTTON._COUNT) {
        return MouseButton.FLAG.NONE;
    } 

    return this.buttons[button].flags;
}

Cursor.prototype.eventMouseMove = function(event) {
    const { pageX, pageY, movementX, movementY } = event;
    const deltaX = this.isPointerLocked ? - movementX : this.positionX - pageX;
    const deltaY = this.isPointerLocked ? - movementY : this.positionY - pageY;

    for(let i = 0; i < MOUSE_BUTTON._COUNT; i++) {
        const button = this.buttons[i];

        button.onMouseMove(deltaX, deltaY);

        if(button.flags & MouseButton.FLAG.DRAG) {
            this.dragEvent.update(i, deltaX, deltaY);
            this.events.emit(Cursor.EVENT.DRAG, this.dragEvent);
        }
    }

    this.positionX = pageX;
    this.positionY = pageY;
}

Cursor.prototype.eventMouseDown = function(event) {
    const buttonID = event.button;

    if(buttonID < 0 || buttonID >= MOUSE_BUTTON._COUNT) {
        return;
    }

    this.buttons[buttonID].onMouseDown();
}   

Cursor.prototype.eventMouseUp = function(event) {
    const buttonID = event.button;

    if(buttonID < 0 || buttonID >= MOUSE_BUTTON._COUNT) {
        return;
    }

    this.buttons[buttonID].onMouseUp();
}

Cursor.prototype.eventMouseScroll = function(event) {
    const { deltaY } = event;
    const direction = deltaY < 0 ? SCROLL_DIRECTION.UP : SCROLL_DIRECTION.DOWN;

    this.scrollEvent.update(direction, deltaY);
    this.events.emit(Cursor.EVENT.SCROLL, this.scrollEvent);
}