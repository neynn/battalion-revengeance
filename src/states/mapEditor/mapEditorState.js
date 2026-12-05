import { State } from "../../../engine/state/state.js";;
import { EditorController } from "./editorController.js";
import { MapEditorInterface } from "./mapEditorInterface.js";
import { BattalionContext } from "../../battalionContext.js";
import { MapEditor } from "../../../engine/map/editor/mapEditor.js";
import { COLOR_TYPE, FACTION_TYPE, TILE_ID } from "../../enums.js";
import { BattalionMap } from "../../map/battalionMap.js";
import { EditRenderer2D } from "../../camera/editRenderer2D.js";
import { TILE_HEIGHT, TILE_WIDTH } from "../../../engine/engine_constants.js";
import { Cursor } from "../../../engine/client/cursor/cursor.js";
import { MOUSE_BUTTON } from "../../../engine/client/input_constants.js";

const createEditContext = function(gameContext, renderer) {
    const { contextManager } = gameContext;
    const context = contextManager.createContext();
    
    context.renderer = renderer;
    context.camera.freeViewport();
    context.camera.setTileSize(TILE_WIDTH, TILE_HEIGHT);
    
    context.setDragButton(MOUSE_BUTTON.LEFT);
    context.enableBuffer();
    context.forceReload();
    context.camera.reloadViewport();

    return context;
}

export const MapEditorState = function() {
    this.mapEditor = new MapEditor();
    this.mapEditor.registerFill(BattalionMap.LAYER.BOTTOM, TILE_ID.GRASS);

    this.controller = new EditorController(this.mapEditor);
    this.renderer = new EditRenderer2D(this.controller);

    this.interfaceID = -1;
    this.contextID = -1;
}

MapEditorState.prototype = Object.create(State.prototype);
MapEditorState.prototype.constructor = MapEditorState;

MapEditorState.prototype.onEnter = function(gameContext, stateMachine) {
    const { states } = gameContext;
    const context = createEditContext(gameContext, this.renderer);
    const camera = context.getCamera();
    const userInterface = new MapEditorInterface(this.controller, this.mapEditor, this.renderer, camera);

    userInterface.load(gameContext);
    userInterface.addClickByName("BUTTON_BACK", (e) => states.setNextState(gameContext, BattalionContext.STATE.MAIN_MENU));
    userInterface.addClickByName("BUTTON_SAVE", (e) => this.controller.saveMap());
    userInterface.addClickByName("BUTTON_CREATE", (e) => this.controller.createMap(gameContext));
    userInterface.addClickByName("BUTTON_LOAD", (e) => this.controller.loadMap(gameContext));
    userInterface.addClickByName("BUTTON_RESIZE", (e) => {
        this.controller.resizeCurrentMap();
        camera.jumpToTile(0, 0);
    }); 

    userInterface.selectTileTool(gameContext);
    
    this.controller.loadArenaAssets(gameContext);
    this.interfaceID = userInterface.getID();
    this.contextID = context.getID();
}

MapEditorState.prototype.onExit = function(gameContext, stateMachine) {
    const { uiManager, contextManager } = gameContext;

    uiManager.destroyContext(this.interfaceID);
    contextManager.destroyContext(this.contextID);

    this.controller.removeMap();
    this.interfaceID = -1;
    this.contextID = -1;

    gameContext.exit();
}