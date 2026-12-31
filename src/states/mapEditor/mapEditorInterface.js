import { Camera2D } from "../../../engine/camera/camera2D.js";
import { Cursor } from "../../../engine/client/cursor/cursor.js";
import { MOUSE_BUTTON } from "../../../engine/client/input_constants.js";
import { MAX_SHAPES_PER_TILE, TILE_HEIGHT, TILE_WIDTH } from "../../../engine/engine_constants.js";
import { getRGBAString } from "../../../engine/graphics/colorHelper.js";
import { TextStyle } from "../../../engine/graphics/textStyle.js";
import { AssetBrowser } from "../../../engine/map/editor/assetBrowser.js";
import { MapEditor } from "../../../engine/map/editor/mapEditor.js";
import { fillTileLine } from "../../../engine/math/math.js";
import { Vec2 } from "../../../engine/math/vec2.js";
import { Container } from "../../../engine/ui/elements/container.js";
import { IM_FLAG, UIContext } from "../../../engine/ui/uiContext.js";
import { Scroller } from "../../../engine/util/scroller.js";
import { EditRenderer2D } from "../../camera/editRenderer2D.js";
import { INPUT_TRIGGER, LAYER_TYPE, TILE_SHAPE, TILE_TYPE } from "../../enums.js";
import { BattalionMap } from "../../map/battalionMap.js";
import { parseLayout } from "../../ui/helpers.js";
import { EditorController } from "./editorController.js";

export const BUTTON_ROWS = 7;
export const BUTTON_COLUMNS = 7;
export const BUTTON_COUNT = BUTTON_ROWS * BUTTON_COLUMNS;

const TileAssetBrowserItem = function() {
    this.typeID = TILE_TYPE.NONE;
    this.shapeForms = new Uint8Array(MAX_SHAPES_PER_TILE);
}

TileAssetBrowserItem.prototype.setShapeForm = function(shapeID, formID) {
    if(shapeID < 0 || shapeID >= MAX_SHAPES_PER_TILE) {
        return;
    }

    this.shapeForms[shapeID] = formID;
}

TileAssetBrowserItem.prototype.getShapeForm = function(shapeID) {
    if(shapeID < 0 || shapeID >= MAX_SHAPES_PER_TILE) {
        return 0;
    }

    return this.shapeForms[shapeID];
}

const createBrushSize = function() {
    return {
        "width": 0,
        "height": 0
    }
}

const fillBrushSize = function(width, height) {
    const size = createBrushSize();

    size.width = width;
    size.height = height;

    return size;
}

const FALLBACK_TILE_ITEM = new TileAssetBrowserItem();
const MAX_CURSOR_TILES_PER_FRAME = 10;
const SLOT_START_Y = 100;
const SLOT_BUTTON_SIZE = 50;
const SLOT_BUTTON_SCALE_X = SLOT_BUTTON_SIZE / TILE_WIDTH;
const SLOT_BUTTON_SCALE_Y = SLOT_BUTTON_SIZE / TILE_HEIGHT;
const SLOT_BUTTON_ID_REGION = 100;

const LAYER_BUTTON_WIDTH = 100;
const LAYER_BUTTON_HEIGHT = 50;
const LAYER_BUTTON_ID_REGION = 200;

const OUTLINE_COLOR = getRGBAString(255, 255, 255, 255);
const HIGHLIGHT_COLOR = getRGBAString(200, 200, 200, 64);
const BACKGROUND_COLOR = getRGBAString(20, 20, 20, 128);

const TEXT_COLOR_VIEW = getRGBAString(238, 238, 238, 255);
const TEXT_COLOR_EDIT = getRGBAString(252, 252, 63, 255);
const TEXT_COLOR_HIDE = getRGBAString(207, 55, 35, 255);

/**
 * 
 * @param {EditorController} controller 
 * @param {MapEditor} editor 
 * @param {EditRenderer2D} renderer 
 * @param {Camera2D} camera
 */
export const MapEditorInterface = function(controller, editor, renderer, camera) {
    UIContext.call(this);

    this.controller = controller;
    this.editor = editor;
    this.renderer = renderer;
    this.camera = camera;
    this.doImmediate = true;

    this.textColorView = [238, 238, 238, 255];
    this.textColorEdit = [252, 252, 63, 255];
    this.textColorHide = [207, 55, 35, 255];

    this.brushSizes = new AssetBrowser("BRUSH_SIZES", 1, createBrushSize());
    this.tileSets = new Scroller(new AssetBrowser("INVALID", BUTTON_COUNT, FALLBACK_TILE_ITEM));

    this.lastToolX = -1;
    this.lastToolY = -1;

    this.registerBrushSizes();
    this.cursorTilesPerFrame = [];

    for(let i = 0; i < MAX_CURSOR_TILES_PER_FRAME; i++) {
        this.cursorTilesPerFrame[i] = new Vec2(0, 0);
    }
}

MapEditorInterface.prototype = Object.create(UIContext.prototype);
MapEditorInterface.prototype.constructor = MapEditorInterface;

MapEditorInterface.prototype.drawRegularButton = function(display, buttonX, buttonY, isHot, text, textColor) {
    const { context } = display;
    const textX = buttonX + LAYER_BUTTON_WIDTH / 2;
    const textY = buttonY + LAYER_BUTTON_HEIGHT / 2;

    context.fillStyle = BACKGROUND_COLOR;
    context.fillRect(buttonX, buttonY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);
    context.fillStyle = textColor;
    context.font = "20px Arial";
    context.textAlign = TextStyle.ALIGN.MIDDLE;
    context.fillText(text, textX, textY);

    if(isHot) {
        context.fillStyle = HIGHLIGHT_COLOR;
        context.fillRect(buttonX, buttonY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);
    }

    context.strokeStyle = OUTLINE_COLOR;
    context.strokeRect(buttonX, buttonY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);
}

MapEditorInterface.prototype.drawLayerButton = function(display, buttonX, buttonY, isHot, state, text) {
    let textColor = TEXT_COLOR_VIEW;

    switch(state) {
        case MapEditor.LAYER_STATE.HIDDEN: {
            textColor = TEXT_COLOR_HIDE;
            break;
        }
        case MapEditor.LAYER_STATE.VISIBLE: {
            textColor = TEXT_COLOR_VIEW;
            break;
        }
        case MapEditor.LAYER_STATE.EDIT: {
            textColor = TEXT_COLOR_EDIT;
            break;
        }
    }

    this.drawRegularButton(display, buttonX, buttonY, isHot, text, textColor);
}

MapEditorInterface.prototype.drawStatefulButton = function(display, buttonX, buttonY, isHot, isActive, text) {
    let textColor = TEXT_COLOR_VIEW;

    if(isActive) {
        textColor = TEXT_COLOR_EDIT;
    }

    this.drawRegularButton(display, buttonX, buttonY, isHot, text, textColor);
}

MapEditorInterface.prototype.selectTileTool = function(gameContext) {
    this.controller.selectTool(gameContext, EditorController.TAB_TYPE.TILE);
    this.enableTileTool(gameContext);
}

MapEditorInterface.prototype.updateBrushSize = function(gameContext, delta = 0) {
    this.brushSizes.scroll(delta);

    const { width, height } = this.brushSizes.getItem(0);

    this.editor.brush.setSize(width, height);
    this.updateMenuText(gameContext);
}

MapEditorInterface.prototype.updateMenuText = function(gameContext) {
    const { textRegistry } = gameContext;
    const assetBrowser = this.tileSets.getValue();
    const tilesetName = textRegistry.getSystemTranslation(assetBrowser.browserID);

    this.getElement("TEXT_PAGE").setText(this.tileSets.getValue().getPageString());
    this.getElement("TEXT_SIZE").setText(this.getSizeInfo());
    this.getElement("TEXT_TILESET").setText(tilesetName);
}

MapEditorInterface.prototype.getSizeInfo = function() {
    const { width, height } = this.brushSizes.getItem(0);
    const pageString = this.brushSizes.getPageString();
    const paintWidth = (width + 1) * 2 - 1;
    const paintHeight = (height + 1) * 2 - 1;

    return `SIZE: ${paintWidth}x${paintHeight} (${pageString})`;
}

MapEditorInterface.prototype.enableTileTool = function(gameContext) {
    const { client } = gameContext;
    const { router, cursor } = client;

    router.useConfig("EDIT", INPUT_TRIGGER);

    this.addClickByName("BUTTON_TILESET_LEFT", (e) => {
        this.tileSets.loop(-1);
        this.tileSets.getValue().setPage(0);
        this.updateMenuText(gameContext);
    });

    this.addClickByName("BUTTON_TILESET_RIGHT", (e) => {
        this.tileSets.loop(1);
        this.tileSets.getValue().setPage(0);
        this.updateMenuText(gameContext);
    });

    this.addClickByName("BUTTON_PERMUTATION", (e) => this.togglePermutation());

    this.addClickByName("BUTTON_PAGE_LAST", (e) => {
        this.tileSets.getValue().backward();
        this.updateMenuText(gameContext);
    }); 

    this.addClickByName("BUTTON_PAGE_NEXT", (e) => {
        this.tileSets.getValue().forward();
        this.updateMenuText(gameContext);
    });  

    this.addClickByName("BUTTON_SCROLL_SIZE", (e) => this.updateBrushSize(gameContext, 1));
    this.updateMenuText(gameContext);
}

MapEditorInterface.prototype.registerTileSets = function(gameContext) {
    const { typeRegistry, tileManager } = gameContext;

    const allSet = new AssetBrowser("MAP_EDITOR_SET_NAME_ALL", BUTTON_COUNT, FALLBACK_TILE_ITEM);
    const bridgeSet = new AssetBrowser("MAP_EDITOR_SET_NAME_TEST", BUTTON_COUNT, FALLBACK_TILE_ITEM);

    for(let i = 1; i < TILE_TYPE._COUNT; i++) {
        const { shapes, isLoaded } = typeRegistry.getTileType(i);
        
        //We skip unloaded tile types to make the ui more compact!
        if(!isLoaded) {
            continue;
        }

        const item = new TileAssetBrowserItem();

        item.typeID = i;

        allSet.addItem(item);

        let shapeIndex = 0;

        for(const { shapeID, allowRandom, allowUnfoldInEditor } of shapes) {
            if(allowRandom || allowUnfoldInEditor) {
                const tileShape = tileManager.getTileShape(shapeID);

                for(let f = 0; f < tileShape.forms.length; f++) {
                    const testItem = new TileAssetBrowserItem();

                    testItem.typeID = i;
                    testItem.setShapeForm(shapeIndex, f);

                    bridgeSet.addItem(testItem);  
                }
            }

            shapeIndex++;
        }
    }

    this.tileSets.addValue(allSet);
    this.tileSets.addValue(bridgeSet);
}

MapEditorInterface.prototype.registerBrushSizes = function() {
    this.brushSizes.addItem(fillBrushSize(0, 0));
    this.brushSizes.addItem(fillBrushSize(1, 1));
    this.brushSizes.addItem(fillBrushSize(2, 2));
    this.brushSizes.addItem(fillBrushSize(3, 3));
    this.brushSizes.addItem(fillBrushSize(4, 4));
}

MapEditorInterface.prototype.drawTileEditor = function(gameContext, display) {
    const { tileManager, gameWindow, typeRegistry, client } = gameContext;
    const { context } = display;
    const container = this.getElement("CONTAINER_TILES");
    const assetBrowser = this.tileSets.getValue();

    let positionX = container._screenX;
    let positionY = container._screenY + SLOT_START_Y;
    let buttonID = SLOT_BUTTON_ID_REGION;
    let index = 0;
    let toolButtonID = LAYER_BUTTON_ID_REGION;
    
    context.fillStyle = HIGHLIGHT_COLOR;
    context.strokeStyle = OUTLINE_COLOR;

    for(let i = 0; i < BUTTON_ROWS; i++) {
        for(let j = 0; j < BUTTON_COLUMNS; j++) {
            const buttonFlags = this.doButton(client, buttonID, positionX, positionY, SLOT_BUTTON_SIZE, SLOT_BUTTON_SIZE);
            const { typeID, shapeForms } = assetBrowser.getItem(index);

            //Use 0, 0 for now!
            this.renderer.drawTileType(gameContext, typeID, shapeForms[0], shapeForms[1], shapeForms[2], context, positionX, positionY, SLOT_BUTTON_SCALE_X, SLOT_BUTTON_SCALE_Y);

            if(buttonFlags & IM_FLAG.HOT) {
                context.fillStyle = HIGHLIGHT_COLOR;
                context.fillRect(positionX, positionY, SLOT_BUTTON_SIZE, SLOT_BUTTON_SIZE);
            }

            context.strokeRect(positionX, positionY, SLOT_BUTTON_SIZE, SLOT_BUTTON_SIZE);

            //Clicking on an empty tile in the asset browser disables the brush!
            if(buttonFlags & IM_FLAG.CLICKED) {
                if(typeID !== TILE_TYPE.NONE) {
                    const { name } = typeRegistry.getTileType(typeID);

                    this.editor.setBrush(typeID, name, shapeForms);
                } else {
                    this.editor.resetBrush();
                }
            }

            positionX += SLOT_BUTTON_SIZE;
            buttonID++;
            index++;
        }

        positionX = container._screenX;
        positionY += SLOT_BUTTON_SIZE;
    }

    const layerX = 0;
    const layerY = gameWindow.height - LAYER_BUTTON_HEIGHT;

    const allX = layerX;
    const allID = toolButtonID++;
    const allFlags = this.doButton(client, allID, allX, layerY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);

    if(allFlags & IM_FLAG.CLICKED) {
        this.editor.resetLayerStates();
        this.editor.resetBrush();
    }

    this.drawLayerButton(display, allX, layerY, (allFlags & IM_FLAG.HOT), MapEditor.LAYER_STATE.VISIBLE, "View All");

    const toolsX = gameWindow.width - LAYER_BUTTON_WIDTH * 5;
    const toolsY = gameWindow.height - LAYER_BUTTON_HEIGHT;

    const autoX = toolsX;
    const autoID = toolButtonID++;
    const autoFlags = this.doButton(client, autoID, autoX, toolsY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);

    const invertX = toolsX + LAYER_BUTTON_WIDTH;
    const invertID = toolButtonID++;
    const invertFlags = this.doButton(client, invertID, invertX, toolsY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);
    
    const eraserX = invertX + LAYER_BUTTON_WIDTH;
    const eraserID = toolButtonID++;
    const eraserFlags = this.doButton(client, eraserID, eraserX, toolsY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);

    const randomX = eraserX + LAYER_BUTTON_WIDTH;
    const randomID = toolButtonID++;
    const randomFlags = this.doButton(client, randomID, randomX, toolsY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);

    const jumpX = randomX + LAYER_BUTTON_WIDTH;
    const jumpID = toolButtonID++;
    const jumpFlags = this.doButton(client, jumpID, jumpX, toolsY, LAYER_BUTTON_WIDTH, LAYER_BUTTON_HEIGHT);
    
    if(autoFlags & IM_FLAG.CLICKED) {
        this.editor.toggleAutotiling();
    }

    if(invertFlags & IM_FLAG.CLICKED) {
        this.editor.toggleInversion();
    }

    if(eraserFlags & IM_FLAG.CLICKED) {
        this.editor.toggleEraser();
    }

    if(randomFlags & IM_FLAG.CLICKED) {
        this.editor.togglePermutation();
    }

    if(jumpFlags & IM_FLAG.CLICKED) {
        this.camera.jumpToTile(0, 0);
    }

    this.drawStatefulButton(display, autoX, toolsY, (autoFlags & IM_FLAG.HOT), this.editor.isAutotiling, "Auto");
    this.drawStatefulButton(display, invertX, toolsY, (invertFlags & IM_FLAG.HOT), this.editor.isInvertingOutOfBounds, "Invert");
    this.drawStatefulButton(display, eraserX, toolsY, (eraserFlags & IM_FLAG.HOT), this.editor.isErasing(), "Erase");
    this.drawStatefulButton(display, randomX, toolsY, (randomFlags & IM_FLAG.HOT), this.editor.isUsingPermutations, "Random");
    this.drawRegularButton(display, jumpX, toolsY, (jumpFlags & IM_FLAG.HOT), "Jump", TEXT_COLOR_VIEW);
}

MapEditorInterface.prototype.onImmediate = function(gameContext, display) {
    const { client } = gameContext;
    const { router, cursor } = client;

    if(router.isTriggered(INPUT_TRIGGER.TOGGLE_AUTOTILER)) {
        this.editor.toggleAutotiling();
    }

    if(router.isTriggered(INPUT_TRIGGER.TOGGLE_ERASER)) {
        this.editor.toggleEraser();
    }

    if(router.isTriggered(INPUT_TRIGGER.TOGGLE_INVERSION)) {
        this.editor.toggleInversion();
    }

    if(router.isTriggered(INPUT_TRIGGER.TOGGLE_RANDOM)) {
        this.editor.togglePermutation();
    }

    if(router.isTriggered(INPUT_TRIGGER.VIEW_ALL)) {
        this.editor.resetLayerStates();
        this.editor.resetBrush();
    }

    if(cursor.isButtonHeld(MOUSE_BUTTON.RIGHT)) {
        const { x, y } = gameContext.getTileAtCursor();

        if(this.lastUseX !== -1 && this.lastUseY !== -1) {
            const tileCount = fillTileLine(this.lastUseX, this.lastUseY, x, y, MAX_CURSOR_TILES_PER_FRAME, this.cursorTilesPerFrame);

            for(let i = 1; i < tileCount; i++) {
                this.controller.useTool(gameContext, this.cursorTilesPerFrame[i].x, this.cursorTilesPerFrame[i].y);
            }
        } else {
            this.controller.useTool(gameContext, x, y);
        }

        this.lastUseX = x;
        this.lastUseY = y;
    } else {
        this.lastUseX = -1;
        this.lastUseY = -1;
    }

    switch(this.controller.currentTab) {
        case EditorController.TAB_TYPE.NONE: {
            break;
        }
        case EditorController.TAB_TYPE.TILE: {
            this.drawTileEditor(gameContext, display);
            break;
        }
    }
}

MapEditorInterface.prototype.load = function(gameContext) {
    const { client } = gameContext;
    const { cursor } = client;

    const CONTAINERS = ["CONTAINER_FILE", "CONTAINER_TILES"];

    parseLayout(gameContext, this, "MAP_EDITOR");

    for(const elementID of CONTAINERS) {
        const element = this.getElement(elementID);

        element.drawFlags |= Container.DRAW_FLAG.BACKGROUND;
        element.backgroundColor = getRGBAString(20, 20, 20, 128);
    }

    cursor.events.on(Cursor.EVENT.SCROLL, ({ direction }) => {
        this.controller.scrollTool(gameContext, direction, this);
    });
}