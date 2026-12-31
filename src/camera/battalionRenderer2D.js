import { Camera2D } from "../../engine/camera/camera2D.js";
import { SparseLayer } from "../../engine/layer/sparseLayer.js";
import { SHAPE } from "../../engine/math/constants.js";
import { SpriteManager } from "../../engine/sprite/spriteManager.js";
import { drawShape, shadeScreen } from "../../engine/util/drawHelper.js";
import { MAX_SHAPES_PER_TILE, TILE_HEIGHT, TILE_WIDTH } from "../../engine/engine_constants.js";
import { BattalionEntity } from "../entity/battalionEntity.js";
import { DIRECTION, LAYER_TYPE, MINE_FORM, MINE_TYPE, MORALE_TYPE, OTHER_FORM, PATH_FLAG, PATH_FORM, RANGE_TYPE, SPRITE_LAYER_TYPE, TILE_SHAPE, TILE_TYPE, UNIT_STATE } from "../enums.js";
import { BattalionMap } from "../map/battalionMap.js";
import { Mine } from "../entity/mine.js";
import { TeamManager } from "../team/teamManager.js";
import { ImageResource } from "../../engine/resources/texture/imageResource.js";
import { drawEntityHealth, getHealthColor } from "./helpers.js";
import { autotile_min_4, Autotiler } from "../../engine/tile/autotiler.js";
import { TextStyle } from "../../engine/graphics/textStyle.js";
import { Renderer2D } from "../../engine/renderer/renderer2D.js";
import { Display } from "../../engine/renderer/display.js";
import { WorldMap } from "../../engine/map/worldMap.js";
import { Sprite } from "../../engine/sprite/sprite.js";
import { Pathfinder } from "../map/pathfinder.js";
import { UI_TEXTURE } from "../ui/constants.js";
import { UNIT_MAX_MOVE_COST } from "../constants.js";
import { drawTextureRegion } from "../../engine/renderer/textureHelpers.js";
import { LAYER_DATA_TYPE } from "../../engine/layer/layerData.js";
import { JAMMER_MAX_USED_TILES, JAMMER_TILES_WITH_NEIGHBORS } from "../jammerData.js";

const MAX_DEFERRED = 128;

export const BattalionRenderer2D = function() {
    Renderer2D.call(this);

    //Each tile has a minCost of 1, which means there will NEVER be more than MAX_MOVE_COST tiles.
    this.pathLayer = new SparseLayer(LAYER_DATA_TYPE.U16, UNIT_MAX_MOVE_COST);
    this.jammerLayer = new SparseLayer(LAYER_DATA_TYPE.U16, JAMMER_MAX_USED_TILES);
    this.deferred = new Int32Array(MAX_DEFERRED);
    this.deferredCount = 0;

    this.teamID = TeamManager.INVALID_ID;
    this.isCurrentActor = false;
    this.pathfinderGeneration = 0;
    this.currentFrame = 0;

    this.showAllJammers = false;
    this.usePerspectives = false;
    this.alwaysDrawHealth = false;
}

BattalionRenderer2D.STEALTH_THRESHOLD = 0.5;

BattalionRenderer2D.prototype = Object.create(Renderer2D.prototype);
BattalionRenderer2D.prototype.constructor = BattalionRenderer2D;

BattalionRenderer2D.prototype.render = function(gameContext, camera, display) {
    const { client, world, tileManager, teamManager, timer, spriteManager } = gameContext;
    const { round, turn, clientTeam } = teamManager;
    const { context } = display;
    const worldMap = world.getWorldMap();

    if(!worldMap) {
        return;
    }

    let tiles = 0;
    let overlays = 0;
    let entities = 0;
    let buildings = 0;
    let gfx = 0;
    let total = 0;

    if(clientTeam !== TeamManager.INVALID_ID) {
        this.isCurrentActor = teamManager.isCurrent(clientTeam);
        this.teamID = clientTeam;
    } else {
        this.isCurrentActor = false;
        this.teamID = TeamManager.INVALID_ID;
    }

    this.currentFrame++;
    
    camera.updateWorldBounds(worldMap.width, worldMap.height);
    
    tiles += this.drawTiles(gameContext, camera, display, worldMap);
    tiles += this.drawMovementNodes(gameContext, camera, display, worldMap.pathfinder);
    //buildings += this.drawBuildings(gameContext, camera, display, worldMap.buildings);

    if(this.showAllJammers) {
        tiles += this.drawJammers(camera, tileManager, display, worldMap);
    } else {
        overlays += this.drawSparseLayer(camera, tileManager, display, this.jammerLayer);
    }

    overlays += this.drawSparseLayer(camera, tileManager, display, this.pathLayer);
    entities += this.drawEntities(gameContext, camera, display, worldMap);
    gfx += this.drawSortedSpriteLayer(spriteManager, timer, camera, display, SPRITE_LAYER_TYPE.GFX);
    total += tiles + overlays + entities + buildings + gfx;

    //this.shadeScreen(camera, display, "#000000", 0.5);

    if(Renderer2D.DEBUG.WORLD) {
        this.debugMap(camera, display, worldMap);
        
        drawShape(display, SHAPE.RECTANGLE, "#222222", 0, 0, 100, 40);

        context.fillStyle = "#467fc9";
        context.fillText(`Turn ${turn} | Round ${round}`, 0, 5);
        context.fillText(`Tiles ${tiles} | Overlays ${overlays}`, 0, 15);
        context.fillText(`Entities ${entities} | Buildings ${buildings}`, 0, 25);
        context.fillText(`GFX ${gfx} | Total ${total}`, 0, 35);  
    }
}

BattalionRenderer2D.prototype.usePathfinderGeneration = function(generation) {
    this.pathfinderGeneration = generation;
}

BattalionRenderer2D.prototype.clearOverlays = function() {
    this.pathLayer.clear();
    this.jammerLayer.clear();
}

BattalionRenderer2D.prototype.showEntityJammerAt = function(gameContext, jammerX, jammerY, jammerRange) {
    const { world } = gameContext;
    const worldMap = world.getWorldMap();
    const tileDeltas = JAMMER_TILES_WITH_NEIGHBORS[jammerRange];

    this.jammerLayer.clear();

    for(let i = 0; i < tileDeltas.length; i += 3) {
        const tileX = jammerX + tileDeltas[i];
        const tileY = jammerY + tileDeltas[i + 1];

        if(!worldMap.isTileOutOfBounds(tileX, tileY)) {
            this.jammerLayer.add(TILE_SHAPE.OTHER, OTHER_FORM.JAMMER, tileX, tileY);
        }
    }
}

/**
 * 
 * @param {*} gameContext 
 * @param {Pathfinder} pathfinder 
 * @returns 
 */
BattalionRenderer2D.prototype.drawMovementNodes = function(gameContext, camera, display, pathfinder) {
    const { tileManager } = gameContext;
    const { context } = display;
    const visitedNodes = pathfinder.visited;
    const generation = pathfinder.searchID;
    const forms = pathfinder.renderForm;

    //Only spectate the given generation.
    if(generation !== this.pathfinderGeneration) {
        return 0;
    }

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
            const formID = forms[index];

            //The node was visited by the latest search.
            if(visitedNodes[index] === generation && formID !== OTHER_FORM._INVALID) {
                this.drawTileAnimation(tileManager.getAnimation(TILE_SHAPE.OTHER, formID), context, renderX, renderY);
                tileCount++;
            }

            index++;
            renderX += tileWidth;
        }

        renderY += tileHeight;
    }

    return tileCount;
}

BattalionRenderer2D.prototype.showEntityPath = function(path, entityX, entityY, isAttacking) {
    let previousX = entityX;
    let previousY = entityY;
    let nextX = -2;
    let nextY = -2;
    let formID = 0;

    this.pathLayer.clear();

    for(let i = 0; i < path.length; i++) {
        const { deltaX, deltaY } = path[i];
        const currentX = previousX + deltaX;
        const currentY = previousY + deltaY;

        if(i < path.length - 1) {
            nextX = currentX + path[i + 1].deltaX;
            nextY = currentY + path[i + 1].deltaY;
        } else {
            nextX = -2;
            nextY = -2;
        }

        formID = autotile_min_4(currentX, currentY, (x, y) => {
            if(previousX === x && previousY === y) {
                return Autotiler.RESPONSE.VALID;
            }

            if(nextX === x && nextY === y) {
                return Autotiler.RESPONSE.VALID;
            }

            return Autotiler.RESPONSE.INVALID;
        });

        previousX = currentX;
        previousY = currentY;

        this.pathLayer.add(TILE_SHAPE.PATH, formID, currentX, currentY);
    }

    //Put the starting node.
    if(path.length !== 0) {
        const { deltaX, deltaY } = path[0];

        if(deltaX === 1) {
            formID = PATH_FORM.RIGHT;
        } else if(deltaX === -1) {
            formID = PATH_FORM.LEFT;
        } else if(deltaY === 1) {
            formID = PATH_FORM.DOWN;
        } else if(deltaY === -1) {
            formID = PATH_FORM.UP;
        }
    } else {
        formID = PATH_FORM.CENTER;
    }

    this.pathLayer.add(TILE_SHAPE.PATH, formID, entityX, entityY);
}

/**
 * 
 * @param {*} gameContext 
 * @param {Camera2D} camera 
 * @param {Display} display 
 * @param {BattalionEntity} entity 
 * @param {Sprite} sprite 
 * @param {number} realTime 
 * @param {number} deltaTime 
 */
BattalionRenderer2D.prototype.drawEntity = function(gameContext, camera, display, entity, sprite, realTime, deltaTime) {
    const { teamManager, spriteRegistry, tileManager } = gameContext;
    const { context } = display;
    const { tileX, tileY, offsetX, offsetY, teamID, renderFlags, opacity, config, direction } = entity;
    const screenX = camera.getScreenX(tileX) + offsetX;
    const screenY = camera.getScreenY(tileY) + offsetY;

    let alpha = opacity;
    let marker = OTHER_FORM._INVALID;

    if(this.usePerspectives) {
        //Is the entity visible to the viewer but below the alpha threshold.
        if(opacity < BattalionRenderer2D.STEALTH_THRESHOLD && (renderFlags & BattalionEntity.RENDER_FLAG.CLOAKED) && teamManager.isAlly(teamID, this.teamID)) {
            alpha = BattalionRenderer2D.STEALTH_THRESHOLD;
        }

        if(this.isCurrentActor && (renderFlags & BattalionEntity.RENDER_FLAG.MARKABLE)) {
            if(teamID === this.teamID) {
                if(!(renderFlags & BattalionEntity.RENDER_FLAG.ACTED)) {
                    marker = OTHER_FORM.MARKER;
                }
            } else {
                marker = OTHER_FORM.MARKER_WEAK;
            }
        }
    } else {
        if(opacity < BattalionRenderer2D.STEALTH_THRESHOLD) {
            alpha = BattalionRenderer2D.STEALTH_THRESHOLD;
        }
    }

    if(alpha > 0) {
        sprite.setPosition(screenX, screenY);
        sprite.setOpacity(alpha);

        //Draw the shaded frame over the sprite and lock the sprite to the first frame.
        if(renderFlags & BattalionEntity.RENDER_FLAG.SHADED) {
            const { state, bitmap, width, height } = spriteRegistry.getShade(config.id, direction);

            sprite.setFrame(0);
            sprite.draw(display, 0, 0);

            if(state === ImageResource.STATE.LOADED) {
                const shadeX = screenX + sprite.offsetX;
                const shadeY = screenY + sprite.offsetY;

                context.drawImage(
                    bitmap,
                    0, 0, width, height,
                    shadeX, shadeY, width, height
                );
            }
        } else {
            sprite.update(realTime, deltaTime);
            sprite.draw(display, 0, 0);
        }

        const vitality = entity.getVitalityCapped();
        
        if(this.alwaysDrawHealth || vitality > 0 && vitality < 1) {
            drawEntityHealth(display, screenX, screenY, vitality);
        }

        if(marker !== OTHER_FORM._INVALID) {
            display.setAlpha(1);

            this.drawTileAnimation(tileManager.getAnimation(TILE_SHAPE.OTHER, marker), context, screenX, screenY);
        }

        if(renderFlags & BattalionEntity.RENDER_FLAG.PROTECTED) {
            this.drawTileAnimation(tileManager.getAnimation(TILE_SHAPE.OTHER, OTHER_FORM.MARKER_PROTECTED), context, screenX, screenY);
        }
    } else {
        if(Renderer2D.DEBUG.SPRITES) {
            sprite.setPosition(screenX, screenY);
            sprite.debug(display, 0, 0);
        }
    }
}

/**
 * 
 * @param {*} gameContext 
 * @param {Camera2D} camera 
 * @param {Display} display 
 * @param {WorldMap} worldMap 
 * @returns 
 */
BattalionRenderer2D.prototype.drawEntities = function(gameContext, camera, display, worldMap) {
    const { timer, world, spriteManager, tileManager, uiData, spriteRegistry, typeRegistry, mapInspector } = gameContext;
    const { lastHoverX, lastHoverY } = mapInspector;
    const { startX, startY, endX, endY, mapWidth } = camera;
    const { realTime, deltaTime } = timer;
    const { entityManager } = world;
    const { entities, hotEntities } = entityManager;
    const mapEntities = worldMap.entities;
    const sprites = spriteManager.pool.elements;
    const currentFrame = this.currentFrame;
    let inspectedEntity = null;
    let inspectedSpriteID = SpriteManager.INVALID_ID;
    let count = 0;

    {
        const index = worldMap.getEntity(lastHoverX, lastHoverY);
        const spriteID = spriteRegistry.getEntitySpriteID(index);

        if(spriteID !== SpriteManager.INVALID_ID) {
            const entity = entities[index];

            if(this.usePerspectives) {
                if(entity.isVisibleTo(gameContext, this.teamID)) {
                    sprites[spriteID].isDrawTime(currentFrame);
                    inspectedEntity = entity;
                    inspectedSpriteID = spriteID;
                }
            } else {
                sprites[spriteID].isDrawTime(currentFrame);
                inspectedEntity = entity;
                inspectedSpriteID = spriteID;
            }
        }
    }

    for(let i = startY; i <= endY; i++) {
        let index = i * mapWidth + startX;

        for(let j = startX; j <= endX; j++) {
            const eIndex = mapEntities[index];
            const spriteID = spriteRegistry.getEntitySpriteID(eIndex);

            if(spriteID !== SpriteManager.INVALID_ID) {
                const sprite = sprites[spriteID];

                if(sprite.isDrawTime(currentFrame)) {
                    const entity = entities[eIndex];

                    if(entity.state !== UNIT_STATE.IDLE) {
                        this.addDeferred(eIndex);
                    } else {
                        this.drawEntity(gameContext, camera, display, entity, sprite, realTime, deltaTime);
                        count++;
                    }
                }
            }

            index++;
        }
    }

    for(let i = 0; i < hotEntities.length; i++) {
        const eIndex = hotEntities[i];
        const spriteID = spriteRegistry.getEntitySpriteID(eIndex);

        if(spriteID !== SpriteManager.INVALID_ID) {   
            const { tileX, tileY } = entities[eIndex];
    
            if(tileX >= startX && tileX <= endX && tileY >= startY && tileY <= endY) {
                const sprite = sprites[spriteID];

                if(sprite.isDrawTime(currentFrame)) {
                    this.addDeferred(eIndex);
                }
            }
        }
    }

    for(let i = 0; i < this.deferredCount; i++) {
        const entityIndex = this.deferred[i];
        const spriteID = spriteRegistry.getEntitySpriteID(entityIndex);

        this.drawEntity(gameContext, camera, display, entities[entityIndex], sprites[spriteID], realTime, deltaTime);
        count++;
    }

    if(inspectedEntity) {
        const { tileX, tileY, cash } = inspectedEntity;
        const unitMorale = inspectedEntity.getMorale();
        const screenX = camera.getScreenX(tileX);
        const screenY = camera.getScreenY(tileY);

        this.drawEntity(gameContext, camera, display, inspectedEntity, sprites[inspectedSpriteID], realTime, deltaTime);
        count++;

        if(cash !== 0) {
            const { context } = display;

            this.drawTileAnimation(tileManager.getAnimation(TILE_SHAPE.OTHER, OTHER_FORM.CASH_BOX), context, screenX, screenY);

            context.textAlign = TextStyle.ALIGN.RIGHT;
            context.fillStyle = "#ffffff";
            context.globalAlpha = 1;
            context.fillText(cash, screenX + TILE_WIDTH - 4, screenY + 50);
            context.textAlign = TextStyle.ALIGN.LEFT;
        }

        if(unitMorale !== MORALE_TYPE.NORMAL) {
            const moraleIcon = typeRegistry.getMoraleType(unitMorale).icon;
            const moraleTexture = uiData.getTexture(UI_TEXTURE.MORALE_ICONS);
            const moraleX = screenX + TILE_WIDTH / 2 - 10;
            const moraleY = screenY - 10;

            drawTextureRegion(moraleTexture, moraleIcon, display, moraleX, moraleY);
        }
    }

    this.deferredCount = 0;

    return count;
}

BattalionRenderer2D.prototype.addDeferred = function(index) {
    if(this.deferredCount < MAX_DEFERRED) {
        this.deferred[this.deferredCount++] = index;
    }
}

BattalionRenderer2D.prototype.drawJammers = function(camera, tileManager, display, worldMap) {
    const { jammers } = worldMap;
    const { context } = display;
    const tileAnimation = tileManager.getAnimation(TILE_SHAPE.OTHER, OTHER_FORM.JAMMER);
    let count = 0;

    for(const [index, field] of jammers) {
        const { tileX, tileY, blockers } = field;

        this.drawTileAnimationClipped(tileAnimation, camera, context, tileX, tileY);
        count++;
    }

    return count;
}

BattalionRenderer2D.prototype.drawTileType = function(gameContext, typeID, baseForm, decoForm, topForm, context, screenX, screenY, scaleX, scaleY) {
    const { tileManager, typeRegistry } = gameContext;
    const { shapes } = typeRegistry.getTileType(typeID);

    for(let i = 0; i < MAX_SHAPES_PER_TILE; i++) {
        const { shapeID } = shapes[i];

        if(shapeID !== TILE_SHAPE.NONE) {
            let form = 0;

            switch(i) {
                case 0: form = baseForm; break;
                case 1: form = decoForm; break;
                case 2: form = topForm; break;
            }

            this.drawTileAnimationScaled(tileManager.getAnimation(shapeID, form), context, screenX, screenY, scaleX, scaleY);
        }
    }
}

BattalionRenderer2D.prototype.drawWorldTile = function(gameContext, tileX, tileY, context, screenX, screenY, scaleX, scaleY) {
    const { tileManager, world, typeRegistry } = gameContext;
    const worldMap = world.getWorldMap();
    const typeID = worldMap.getTile(LAYER_TYPE.TILE_TYPE, tileX, tileY);

    if(typeID > TILE_TYPE.NONE) {
        const baseFormID = worldMap.getTile(LAYER_TYPE.BASE_FORM, tileX, tileY);
        const decoFormID = worldMap.getTile(LAYER_TYPE.DECO_FORM, tileX, tileY);
        const topFormID = worldMap.getTile(LAYER_TYPE.TOP_FORM, tileX, tileY);

        this.drawTileType(gameContext, typeID, baseFormID, decoFormID, topFormID, context, screenX, screenY, scaleX, scaleY);
    }
}

/**
 * 
 * @param {*} gameContext 
 * @param {Camera2D} camera 
 * @param {Display} display 
 * @param {BattalionMap} worldMap 
 * @returns 
 */
BattalionRenderer2D.prototype.drawTiles = function(gameContext, camera, display, worldMap) {
    const { tileManager, spriteManager, timer, spriteRegistry, typeRegistry } = gameContext;
    const { realTime, deltaTime } = timer;
    const { context } = display;

    const tileLayer = worldMap.getLayer(LAYER_TYPE.TILE_TYPE).buffer;
    const baseFormLayer = worldMap.getLayer(LAYER_TYPE.BASE_FORM).buffer;
    const decoFormLayer = worldMap.getLayer(LAYER_TYPE.DECO_FORM).buffer;
    const topFormLayer = worldMap.getLayer(LAYER_TYPE.TOP_FORM).buffer;
    const buildingLayer = worldMap.getLayer(LAYER_TYPE.BUILDING).buffer;
    const mineLayer = worldMap.getLayer(LAYER_TYPE.MINE).buffer;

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

    const sprites = spriteManager.pool.elements;
    const buildings = worldMap.buildings;
    const mines = worldMap.mines;

    let drawCount = 0;
    let renderY = (startY - wTileY) * tileHeight - viewportY;

    display.setAlpha(1);

    for(let i = startY; i <= endY; i++) {
        let index = i * mapWidth + startX;
        let renderX = (startX - wTileX) * tileWidth - viewportX;

        for(let j = startX; j <= endX; j++) {
            const typeID = tileLayer[index];
            const buildingID = buildingLayer[index];
            const mineID = mineLayer[index];
            const { shapes } = typeRegistry.getTileType(typeID);

            for(let s = 0; s < MAX_SHAPES_PER_TILE; s++) {
                const { shapeID } = shapes[s];

                if(shapeID !== TILE_SHAPE.NONE) {
                    let form = 0;

                    switch(s) {
                        case 0: form = baseFormLayer[index]; break;
                        case 1: form = decoFormLayer[index]; break;
                        case 2: form = topFormLayer[index]; break;
                    }

                    this.drawTileAnimation(tileManager.getAnimation(shapeID, form), context, renderX, renderY);
                    drawCount++;
                }
            }

            if(buildingID !== -1) {
                const building = buildings[buildingID];
                const spriteID = spriteRegistry.getBuildingSpriteID(building.index);

                if(spriteID !== SpriteManager.INVALID_ID) {
                    if(building.dirty) {
                        spriteRegistry.updateBuildingSprite(gameContext, building, spriteID);
                        building.dirty = false;
                    }

                    const sprite = sprites[spriteID];
                    const screenX = camera.getScreenX(building.tileX);
                    const screenY = camera.getScreenY(building.tileY);

                    sprite.setPosition(screenX, screenY);
                    sprite.update(realTime, deltaTime);
                    sprite.draw(display, 0, 0);
                    drawCount++;
                }
            }

            if(mineID !== -1) {
                const mine = mines[mineID];
                let alpha = 1;
                let isDrawable = true;

                if(this.usePerspectives) {
                    if(mine.opacity < BattalionRenderer2D.STEALTH_THRESHOLD && mine.isVisibleTo(gameContext, this.teamID)) {
                        alpha = BattalionRenderer2D.STEALTH_THRESHOLD;
                    } else {
                        alpha = mine.opacity;

                        if(alpha === 0) {
                            isDrawable = false;
                        }
                    }
                } else if(mine.flags & Mine.FLAG.HIDDEN) {
                    alpha = BattalionRenderer2D.STEALTH_THRESHOLD;
                }

                if(isDrawable) {
                    display.setAlpha(alpha);

                    switch(mine.config.id) {
                        case MINE_TYPE.LAND: {
                            this.drawTileAnimation(tileManager.getAnimation(TILE_SHAPE.MINE, MINE_FORM.LAND), context, renderX, renderY);
                            break;
                        }
                        case MINE_TYPE.SEA: {
                            this.drawTileAnimation(tileManager.getAnimation(TILE_SHAPE.MINE, MINE_FORM.LAND), context, renderX, renderY);
                            break;
                        }
                    }

                    display.setAlpha(1);
                    drawCount++;
                }
            }

            index++;
            renderX += tileWidth;
        }

        renderY += tileHeight;
    }

    return drawCount;
}

BattalionRenderer2D.prototype.drawBuildings = function(gameContext, camera, display, buildings) {
    const { spriteManager, timer, spriteRegistry } = gameContext;
    const { realTime, deltaTime } = timer;
    const sprites = spriteManager.pool.elements;
    const startX = camera.startX;
    const startY = camera.startY;
    const endX = camera.endX;
    const endY = camera.endY;
    let count = 0;

    for(let i = 0; i < buildings.length; i++) {
        const building = buildings[i];
        const { tileX, tileY, index, dirty } = building;

        if(tileX >= startX && tileX <= endX && tileY >= startY && tileY <= endY) {
            const spriteID = spriteRegistry.getBuildingSpriteID(index);

            if(spriteID !== SpriteManager.INVALID_ID) {
                if(dirty) {
                    spriteRegistry.updateBuildingSprite(gameContext, building, spriteID);
                    building.dirty = false;
                }

                const sprite = sprites[spriteID];
                const screenX = camera.getScreenX(tileX);
                const screenY = camera.getScreenY(tileY);

                sprite.setPosition(screenX, screenY);
                sprite.update(realTime, deltaTime);
                sprite.draw(display, 0, 0);
                count++;
            }
        }
    }

    return count;
}

BattalionRenderer2D.prototype.shadeScreen = function(camera, display, color, alpha) {
    const { width, height } = display;
    let drawWidth = width;
    let drawHeight = height;

    shadeScreen(display, color, alpha, drawWidth, drawHeight);
}

BattalionRenderer2D.prototype.debugMap = function(camera, display, worldMap) {
    const { context } = display;
    const { tileWidth, tileHeight } = camera;
    const scaleX = Math.floor(tileWidth / 6);
    const scaleY = Math.floor(tileHeight / 6);

    context.globalAlpha = 1;
    context.font = `${scaleX}px Arial`;
    context.textBaseline = "middle";
    context.textAlign = "left";

    this.drawTilesWithCallback(camera, (tileX, tileY, index, renderX, renderY) => {
        context.fillStyle = "#0000ff";
        context.fillText(`${tileX} | ${tileY}`, renderX + scaleX, renderY + tileHeight - scaleY);

        if(worldMap.hasFlag(WorldMap.FLAG.FORCED_INVERSION, tileX, tileY)) {
            context.fillStyle = "#aac515";
            context.fillText(`INV`, renderX + scaleX, renderY - scaleY + 26);
        }
    });

    this.drawMapOutlines(camera, context);
}