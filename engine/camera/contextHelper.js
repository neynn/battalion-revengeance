import { Cursor } from "../client/cursor/cursor.js";
import { transformWorldToTile } from "../math/transform2D.js";
import { ContextManager } from "../renderer/contextManager.js";

/**
 * 
 * @param {Cursor} cursor 
 * @param {ContextManager} contextManager 
 * @returns 
 */
export const getCursorPosition = function(cursor, contextManager) {
    const context = contextManager.getCollidedContext(cursor.positionX, cursor.positionY, cursor.radius);

    if(!context) {
        return {
            "x": -1,
            "y": -1,
            "r": cursor.radius
        }
    }

    const { x, y } = context.getWorldPosition(cursor.positionX, cursor.positionY);

    return {
        "x": x,
        "y": y,
        "r": cursor.radius
    };
}

/**
 * 
 * @param {Cursor} cursor 
 * @param {ContextManager} contextManager 
 * @returns 
 */
export const getCursorTile = function(cursor, contextManager) {
    const context = contextManager.getCollidedContext(cursor.positionX, cursor.positionY, cursor.radius);

    if(!context) {
        return {
            "x": -1,
            "y": -1
        }
    }

    const { x, y } = context.getWorldPosition(cursor.positionX, cursor.positionY);
    const mouseTile = transformWorldToTile(x, y);

    return mouseTile;
}