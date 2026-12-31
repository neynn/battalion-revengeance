import { Brush } from "../../engine/map/editor/brush.js";
import { MapEditor } from "../../engine/map/editor/mapEditor.js";
import { WorldMap } from "../../engine/map/worldMap.js";
import { Renderer2D } from "../../engine/renderer/renderer2D.js";
import { LAYER_TYPE, OTHER_FORM, TILE_SHAPE } from "../enums.js";
import { EditorController } from "../states/mapEditor/editorController.js";
import { BattalionRenderer2D } from "./battalionRenderer2D.js";

/**
 * 
 * @param {EditorController} controller 
 */
export const EditRenderer2D = function(controller) {
    BattalionRenderer2D.call(this);

    this.overlayAlpha = 0.75;
    this.overlayColor = "#eeeeee";
    this.controller = controller;
}

EditRenderer2D.prototype = Object.create(BattalionRenderer2D.prototype);
EditRenderer2D.prototype.constructor = EditRenderer2D;

EditRenderer2D.prototype.drawBuildingProxies = function(gameContext, camera, display) {
    const { spriteRegistry, spriteManager } = gameContext;
    const { context } = display;
    const proxies = this.controller.buildingTool.buildingProxies;

    for(const proxy of proxies) {
        const { typeID, colorID, tileX, tileY } = proxy;

        if(camera.isTileVisible(tileX, tileY)) {
            const spriteTypeID = spriteRegistry.getBuildingSpriteDefinitionID(typeID);
            const definition = spriteManager.getDefinition(spriteTypeID);

            if(definition) {
                const screenX = camera.getScreenX(tileX);
                const screenY = camera.getScreenY(tileY);

                this.drawSpriteFrame(context, definition, 0, colorID, screenX, screenY);
            }
        }
    }
}

EditRenderer2D.prototype.render = function(gameContext, camera, display) {
    const { world, tileManager } = gameContext;
    const worldMap = world.getWorldMap();

    if(!worldMap) {
        return;
    }

    camera.updateWorldBounds(worldMap.width, worldMap.height);

    this.drawTiles(gameContext, camera, display, worldMap);

    if(this.showAllJammers) {
        this.drawJammers(camera, tileManager, display, worldMap);
    }

    this.drawBuildingProxies(gameContext, camera, display);
    this.drawEntities(gameContext, camera, display, worldMap);
    this.drawHoverTile(gameContext, camera, display);

    if(Renderer2D.DEBUG.WORLD) {
        this.debugMap(camera, display, worldMap);
    }
}

EditRenderer2D.prototype.drawHoverTile = function(gameContext, camera, display) {
    const { context } = display;
    const { id, name, width, height, forms, mode } = this.controller.editor.brush;

    if(mode === Brush.MODE.NONE) {
        return;
    }

    const { tileManager } = gameContext;
    const { x, y } = gameContext.getTileAtCursor();
    const previousAlpha = context.globalAlpha;

    context.globalAlpha = this.overlayAlpha;
    context.fillStyle = this.overlayColor;
    context.textAlign = "center";

    const startX = x - width;
    const startY = y - height;
    const endX = x + width;
    const endY = y + height;

    for(let i = startY; i <= endY; i++) {
        for(let j = startX; j <= endX; j++) {
            const screenX = camera.getScreenX(j);
            const screenY = camera.getScreenY(i);

            //Depending on the mode, either the empty tile or the correct tile is drawn!
            if(mode === Brush.MODE.ERASE) {
                this.drawTileAnimationScaled(tileManager.getAnimation(TILE_SHAPE.NONE, 0), context, screenX, screenY, 1, 1);
            } else {
                this.drawTileType(gameContext, id, forms[0], forms[1], forms[2], context, screenX, screenY, 1, 1);
            }
            
            this.drawTileAnimation(tileManager.getAnimation(TILE_SHAPE.OTHER, OTHER_FORM.JAMMER), context, screenX, screenY);

            context.fillText(name, screenX + this.halfTileWidth, screenY);
        }
    }

    context.globalAlpha = previousAlpha;
}