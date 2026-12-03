import { getCursorTile } from "../../engine/camera/contextHelper.js";
import { MapEditor } from "../../engine/map/editor/mapEditor.js";
import { Renderer2D } from "../../engine/renderer/renderer2D.js";
import { TileManager } from "../../engine/tile/tileManager.js";
import { LAYER_TYPE, TILE_ID } from "../enums.js";
import { BattalionMap } from "../map/battalionMap.js";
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

/**
 * 
 * @param {*} gameContext 
 * @param {Camera2D} camera 
 * @param {Display} display 
 * @param {WorldMap} worldMap 
 * @returns 
 */
EditRenderer2D.prototype.drawTiles = function(gameContext, camera, display, worldMap) {
    const { tileManager } = gameContext;
    const { context } = display;
    const mapEditor = this.controller.editor;

    const bottomLayer = worldMap.getLayer(BattalionMap.LAYER.BOTTOM);
    const middleLayer = worldMap.getLayer(BattalionMap.LAYER.MIDDLE);
    const topLayer = worldMap.getLayer(BattalionMap.LAYER.TOP);

    const bottomBuffer = bottomLayer.buffer;
    const bottomAlpha = mapEditor.getLayerAlpha(BattalionMap.LAYER.BOTTOM);
    const middleBuffer = middleLayer.buffer;
    const middleAlpha = mapEditor.getLayerAlpha(BattalionMap.LAYER.MIDDLE);
    const topBuffer = topLayer.buffer;
    const topAlpha = mapEditor.getLayerAlpha(BattalionMap.LAYER.TOP);

    const wTileX = camera.tileX;
    const wTileY = camera.tileY;
    const startX = camera.startX;
    const startY = camera.startY;
    const endX = camera.endX;
    const endY = camera.endY;
    const mapWidth = camera.mapWidth;
    const tileWidth = camera.tileWidth;
    const tileHeight = camera.tileHeight;
    const viewportX = camera.fOffsetX;
    const viewportY = camera.fOffsetY;

    let tileCount = 0;
    let renderY = (startY - wTileY) * tileHeight - viewportY;

    display.setAlpha(1);
    
    for(let i = startY; i <= endY; i++) {
        let index = i * mapWidth + startX;
        let renderX = (startX - wTileX) * tileWidth - viewportX;

        for(let j = startX; j <= endX; j++) {
            const bottomID = bottomBuffer[index];
            const middleID = middleBuffer[index];
            const topID = topBuffer[index];

            if(bottomID !== 0) {
                context.globalAlpha = bottomAlpha;
                this.drawTile(tileManager, bottomID, context, renderX, renderY);
                tileCount++;
            }

            if(middleID !== 0) {
                context.globalAlpha = middleAlpha;
                this.drawTile(tileManager, middleID, context, renderX, renderY);
                tileCount++;
            }

            if(topID !== 0) {
                context.globalAlpha = topAlpha;
                this.drawTile(tileManager, topID, context, renderX, renderY);
                tileCount++;
            }

            index++;
            renderX += tileWidth;
        }

        renderY += tileHeight;
    }

    return tileCount;
}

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
    const { id, name, width, height } = this.controller.editor.brush;

    if(id === TileManager.TILE_ID.INVALID) {
        return;
    }

    const { tileManager } = gameContext;
    const { x, y } = getCursorTile(gameContext);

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

            this.drawTile(tileManager, id, context, screenX, screenY);
            this.drawTile(tileManager, TILE_ID.JAMMER, context, screenX, screenY);

            context.fillText(name, screenX + this.halfTileWidth, screenY);
        }
    }
}