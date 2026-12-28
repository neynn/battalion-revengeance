import { KEY, getKeyByCode } from "./input_constants.js";

export const Keyboard = function() {
    this.keyFlags = new Uint8Array(KEY._COUNT);
    this.currentKeyStates = new Uint8Array(KEY._COUNT);
    this.previousKeyStates = new Uint8Array(KEY._COUNT);

    document.addEventListener("keydown", (event) => this.onKeyDown(event));
    document.addEventListener("keyup", (event) => this.onKeyUp(event));
    document.addEventListener("blur", (event) => this.upAllKeys());
    document.addEventListener("focus", (event) => this.upAllKeys());
}

Keyboard.KEY_STATE = {
    UP: 0,
    DOWN: 1
};

Keyboard.KEY_FLAG = {
    NONE: 0,
    NO_DEFAULT: 1 << 0
};

Keyboard.prototype.upAllKeys = function() {
    for(let i = 0; i < KEY._COUNT; i++) {
        this.currentKeyStates[i] = Keyboard.KEY_STATE.UP;
    }
}

Keyboard.prototype.exit = function() {
    for(let i = 0; i < KEY._COUNT; i++) {
        this.currentKeyStates[i] = Keyboard.KEY_STATE.UP;
        this.previousKeyStates[i] = Keyboard.KEY_STATE.UP;
        this.keyFlags[i] = Keyboard.KEY_FLAG.NONE;
    }
}

Keyboard.prototype.isKeyPressed = function(keyID) {
    if(keyID < 0 || keyID >= KEY._COUNT) {
        return false;
    }

    return this.currentKeyStates[keyID] === Keyboard.KEY_STATE.DOWN && this.previousKeyStates[keyID] === Keyboard.KEY_STATE.UP;
}

Keyboard.prototype.isKeyReleased = function(keyID) {
    if(keyID < 0 || keyID >= KEY._COUNT) {
        return false;
    }

    return this.currentKeyStates[keyID] === Keyboard.KEY_STATE.UP && this.previousKeyStates[keyID] === Keyboard.KEY_STATE.DOWN;
}

Keyboard.prototype.isKeyHeld = function(keyID) {
    if(keyID < 0 || keyID >= KEY._COUNT) {
        return false;
    }

    return this.currentKeyStates[keyID] === Keyboard.KEY_STATE.DOWN;
}

Keyboard.prototype.updateKeyStates = function() {
    //The current key state gets put as the previous one.
    for(let i = 0; i < KEY._COUNT; i++) {
        this.previousKeyStates[i] = this.currentKeyStates[i];
    }
}

Keyboard.prototype.onKeyDown = function(event) {
    const keyCode = event.key;
    const keyID = getKeyByCode(keyCode);

    if(keyID !== KEY._INVALID) {
        const keyState = this.currentKeyStates[keyID];
        const keyFlags = this.keyFlags[keyID];

        if(keyFlags & Keyboard.KEY_FLAG.NO_DEFAULT) {
            event.preventDefault();
        }

        if(!event.repeat) {
            this.currentKeyStates[keyID] = Keyboard.KEY_STATE.DOWN;
        }
    }
}

Keyboard.prototype.onKeyUp = function(event) {
    const keyCode = event.key;
    const keyID = getKeyByCode(keyCode);

    if(keyID !== KEY._INVALID) {
        const keyState = this.currentKeyStates[keyID];
        const keyFlags = this.keyFlags[keyID];

        if(keyFlags & Keyboard.KEY_FLAG.NO_DEFAULT) {
            event.preventDefault();
        }

        this.currentKeyStates[keyID] = Keyboard.KEY_STATE.UP;
    }
}

Keyboard.prototype.reserve = function(keyID) {
    if(keyID >= 0 && keyID < KEY._COUNT) {    
        this.keyFlags[keyID] |= Keyboard.KEY_FLAG.NO_DEFAULT;
    }
}

Keyboard.prototype.free = function(keyID) {
    if(keyID >= 0 && keyID < KEY._COUNT) {    
        this.keyFlags[keyID] &= ~Keyboard.KEY_FLAG.NO_DEFAULT;
    }
}