import { Camera2D } from "../camera/camera2D.js";
import { TILE_FRAME_SIZE, TILE_HEIGHT, TILE_WIDTH } from "../engine_constants.js";
import { SparseLayer } from "../layer/sparseLayer.js";
import { ImageResource } from "../resources/texture/imageResource.js";

export const Renderer2D = function() {
    this.tileWidth = TILE_WIDTH;
    this.tileHeight = TILE_HEIGHT;
    this.halfTileWidth = this.tileWidth / 2;
    this.halfTileHeight = this.tileHeight / 2;
}

Renderer2D.DEBUG = {
    SPRITES: false,
    WORLD: false
};

Renderer2D.prototype.render = function(gameContext, camera, context) {}

Renderer2D.prototype.drawSpriteFrame = function(context, definition, frame, colorID, screenX, screenY) {
    const { frameCount, frames, texture, offsetX, offsetY } = definition;

    if(frame >= 0 && frame < frameCount) {
        const { state, bitmap } = texture.getImageVariant(colorID);
        const { x, y, w, h } = frames[frame];

        if(state === ImageResource.STATE.LOADED) {
            context.drawImage(
                bitmap,
                x, y, w, h, 
                screenX + offsetX, screenY + offsetY, w, h
            );
        }
    }
}

Renderer2D.prototype.drawEmptyTile = function(context, screenX, screenY) {
    context.fillStyle = "#000000";
    context.fillRect(screenX, screenY, this.halfTileWidth, this.halfTileHeight);
    context.fillRect(screenX + this.halfTileWidth, screenY + this.halfTileHeight, this.halfTileWidth, this.halfTileHeight);
    context.fillStyle = "#701867";
    context.fillRect(screenX + this.halfTileWidth, screenY, this.halfTileWidth, this.halfTileHeight);
    context.fillRect(screenX, screenY + this.halfTileHeight, this.halfTileWidth, this.halfTileHeight);
}

Renderer2D.prototype.drawEmptyTileScaled = function(context, screenX, screenY, scaleX, scaleY) {
    const width = Math.floor(this.halfTileWidth * scaleX);
    const height = Math.floor(this.halfTileHeight * scaleY);

    context.fillStyle = "#000000";
    context.fillRect(screenX, screenY, width, height);
    context.fillRect(screenX + width, screenY + height, width, height);

    context.fillStyle = "#701867";
    context.fillRect(screenX + width, screenY, width, height);
    context.fillRect(screenX, screenY + height, width, height);
}

Renderer2D.prototype.drawTileAnimationScaled = function(animation, context, screenX, screenY, scaleX, scaleY) {
    const { image, frameData, framePtr } = animation;
    const { state, bitmap } = image;

    if(state === ImageResource.STATE.LOADED) {
        const count = frameData[framePtr]; 
        let frame_ptr = framePtr;

        for(let i = 0; i < count; i++) {
            const frameX = frameData[frame_ptr + 1];
            const frameY = frameData[frame_ptr + 2];
            const width = frameData[frame_ptr + 3];
            const height = frameData[frame_ptr + 4];
            const offsetX = frameData[frame_ptr + 5];
            const offsetY = frameData[frame_ptr + 6];

            context.drawImage(
                bitmap,
                frameX, frameY, width, height,
                Math.floor(screenX + offsetX * scaleX), Math.floor(screenY + offsetY * scaleY),
                Math.floor(width * scaleX), Math.floor(height * scaleY)
            );

            frame_ptr += TILE_FRAME_SIZE;
        }
    } else {
        this.drawEmptyTileScaled(context, screenX, screenY, scaleX, scaleY);
    } 
}

Renderer2D.prototype.drawTileAnimation = function(animation, context, screenX, screenY) {
    const { image, frameData, framePtr } = animation;
    const { state, bitmap } = image;

    if(state === ImageResource.STATE.LOADED) {
        const count = frameData[framePtr]; 
        let frame_ptr = framePtr;

        for(let i = 0; i < count; i++) {
            const frameX = frameData[frame_ptr + 1];
            const frameY = frameData[frame_ptr + 2];
            const width = frameData[frame_ptr + 3];
            const height = frameData[frame_ptr + 4];
            const offsetX = frameData[frame_ptr + 5];
            const offsetY = frameData[frame_ptr + 6];

            context.drawImage(
                bitmap,
                frameX, frameY, width, height,
                screenX + offsetX, screenY + offsetY,
                width, height
            );

            frame_ptr += TILE_FRAME_SIZE;
        }
    } else {
        this.drawEmptyTile(context, screenX, screenY);
    } 
}

Renderer2D.prototype.drawTileShape = function(tileManager, shapeID, formID, context, screenX, screenY) {
    const tileShape = tileManager.getTileShape(shapeID);
    const animationID = tileShape.getForm(formID);
    const tileAnimation = tileManager.getTileAnimation(animationID);

    this.drawTileAnimation(tileAnimation, context, screenX, screenY);
}

Renderer2D.prototype.drawTileShapeScaled = function(tileManager, shapeID, formID, context, screenX, screenY, scaleX, scaleY) {
    const tileShape = tileManager.getTileShape(shapeID);
    const animationID = tileShape.getForm(formID);
    const tileAnimation = tileManager.getTileAnimation(animationID);

    this.drawTileAnimationScaled(tileAnimation, context, screenX, screenY, scaleX, scaleY);
}

Renderer2D.prototype.drawTileShapeClipped = function(tileManager, shapeID, formID, camera, context, tileX, tileY) {
    const { startX, endX, startY, endY } = camera;

    //TODO(neyn): startX/startY no longer tell visibility!
    //tile - this.tile and check if > 0 && < wViewport / SIZE
    if(tileX >= startX && tileX <= endX && tileY >= startY && tileY <= endY) {
        const screenX = camera.getScreenX(tileX);
        const screenY = camera.getScreenY(tileY);

        this.drawTileShape(tileManager, shapeID, formID, context, screenX, screenY);
    }
}

Renderer2D.prototype.drawSparseLayer = function(camera, tileManager, display, layer) {
    const { buffer, count } = layer;
    const { context } = display;
    const wTileX = camera.tileX;
    const wTileY = camera.tileY;
    const startX = camera.startX;
    const startY = camera.startY;
    const endX = camera.endX;
    const endY = camera.endY;
    const tileWidth = camera.tileWidth;
    const tileHeight = camera.tileHeight;
    const offsetX = camera.fOffsetX;
    const offsetY = camera.fOffsetY;

    let index = 0;
    let drawCount = 0;

    for(let i = 0; i < count; i++) {
        const shapeID = buffer[index];
        const formID = buffer[index + 1];
        const tileX = buffer[index + 2];
        const tileY = buffer[index + 3];

        if(tileX >= startX && tileX <= endX && tileY >= startY && tileY <= endY) {
            const screenX = (tileX - wTileX) * tileWidth - offsetX;
            const screenY = (tileY - wTileY) * tileHeight - offsetY;

            this.drawTileShape(tileManager, shapeID, formID, context, screenX, screenY);
            drawCount++;
        }

        index += SparseLayer.ELEMENT_COUNT;
    }

    return drawCount;
}

Renderer2D.prototype.drawTileBuffer = function(camera, tileManager, context, buffer) {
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

    let count = 0;
    let renderY = (startY - wTileY) * tileHeight - viewportY;

    for(let i = startY; i <= endY; i++) {
        let index = i * mapWidth + startX;
        let renderX = (startX - wTileX) * tileWidth - viewportX;

        for(let j = startX; j <= endX; j++) {
            const tileID = buffer[index];

            if(tileID !== 0) {
                //Here the buffer can be implemented!
                count++;
            }

            index++;
            renderX += tileWidth;
        }

        renderY += tileHeight;
    }

    return count;
}

Renderer2D.prototype.drawSpriteLayer = function(gameContext, camera, display, layerID) {
    const { timer, spriteManager } = gameContext;
    const { realTime, deltaTime } = timer;
    const viewportLeftEdge = camera.getWorldX();
    const viewportTopEdge = camera.getWorldY();
    const viewportRightEdge = viewportLeftEdge + camera.wViewportWidth;
    const viewportBottomEdge = viewportTopEdge + camera.wViewportHeight;
    const layer = spriteManager.getLayer(layerID);
    const length = layer.length;
    let count = 0;

    for(let i = 0; i < length; i++) {
        const sprite = layer[i];
        const isVisible = sprite.isVisible(viewportRightEdge, viewportLeftEdge, viewportBottomEdge, viewportTopEdge);

        if(isVisible) {
            sprite.update(realTime, deltaTime);
            sprite.draw(display, viewportLeftEdge, viewportTopEdge);

            if(Renderer2D.DEBUG.SPRITES) {
                sprite.debug(display, viewportLeftEdge, viewportTopEdge);
            }

            count++;
        }
    }

    return count;
}

Renderer2D.prototype.drawSortedSpriteLayer = function(gameContext, camera, display, layerID) {
    const { timer, spriteManager } = gameContext;
    const { realTime, deltaTime } = timer;
    const viewportLeftEdge = camera.getWorldX();
    const viewportTopEdge = camera.getWorldY();
    const viewportRightEdge = viewportLeftEdge + camera.wViewportWidth;
    const viewportBottomEdge = viewportTopEdge + camera.wViewportHeight;
    const layer = spriteManager.getLayer(layerID);
    const length = layer.length;
    const sprites = [];
    let count = 0;

    for(let i = 0; i < length; i++) {
        const sprite = layer[i];
        const isVisible = sprite.isVisible(viewportRightEdge, viewportLeftEdge, viewportBottomEdge, viewportTopEdge);

        if(isVisible) {
            sprites.push(sprite);
            count++;
        }
    }

    sprites.sort((current, next) => current.positionY - next.positionY);

    for(let i = 0; i < count; i++) {
        const sprite = sprites[i];

        sprite.update(realTime, deltaTime);
        sprite.draw(display, viewportLeftEdge, viewportTopEdge);

        if(Renderer2D.DEBUG.SPRITES) {
            sprite.debug(display, viewportLeftEdge, viewportTopEdge);
        }
    }

    return count;
}

Renderer2D.prototype.drawTilesWithCallback = function(camera, onDraw) {
    const { startY, endY, mapWidth, startX, endX } = camera;
    let count = 0;

    for(let i = startY; i <= endY; i++) {
        const renderY = camera.getScreenY(i);
        let index = i * mapWidth + startX;

        for(let j = startX; j <= endX; j++) {
            const renderX = camera.getScreenX(j);

            onDraw(j, i, index, renderX, renderY);
            count++;
            index++;
        }
    }

    return count;
}

Renderer2D.prototype.drawMapOutlines = function(camera, context) {
    const LINE_SIZE = 2;
    const { startY, endY, startX, endX, wViewportWidth, wViewportHeight } = camera;

    context.fillStyle = "#dddddd";

    for(let i = startY; i <= endY + 1; i++) {
        const renderY = camera.getScreenY(i);

        context.fillRect(0, renderY, wViewportWidth, LINE_SIZE);
    }

    for (let j = startX; j <= endX + 1; j++) {
        const renderX = camera.getScreenX(j);

        context.fillRect(renderX, 0, LINE_SIZE, wViewportHeight);
    }
}