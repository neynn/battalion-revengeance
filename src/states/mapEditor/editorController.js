import { PrettyJSON } from "../../../engine/resources/prettyJSON.js";
import { MapSystem } from "../../systems/map.js";
import { clampValue } from "../../../engine/math/math.js";
import { Cursor } from "../../../engine/client/cursor/cursor.js";
import { BUILDING_TYPE, CLIMATE_TYPE, COLOR_TYPE, FACTION_TYPE } from "../../enums.js";
import { BuildingProxy } from "../../editor/proxies/buildingProxy.js";
import { TextureRegistry } from "../../../engine/resources/texture/textureRegistry.js";
import { BuildingTool } from "./tools/buildingTool.js";
import { MapEditor } from "../../../engine/map/editor/mapEditor.js";
import { EDITOR_DEFAULT_TILE_COLUMNS, EDITOR_DEFAULT_TILE_ROWS, EDITOR_MAX_TILE_COLUMNS, EDITOR_MAX_TILE_ROWS } from "../../editor/editor_constants.js";
import { TileManager } from "../../../engine/tile/tileManager.js";
import { BattalionMap } from "../../map/battalionMap.js";

/**
 * 
 * @param {MapEditor} mapEditor 
 */
export const EditorController = function(mapEditor) {
    this.editor = mapEditor;
    this.buildingTool = new BuildingTool();

    this.currentTab = EditorController.TAB_TYPE.NONE;
    this.currentColor = COLOR_TYPE.RED;
    this.currentFaction = FACTION_TYPE.RED;
    this.currentBuilding = BUILDING_TYPE.COMMAND_CENTER;
    this.editorTexture = TextureRegistry.EMPTY_TEXTURE;
}

EditorController.TAB_TYPE = {
    NONE: 0,
    TILE: 1,
    UNIT: 2,
    BUILDING: 3
};

EditorController.prototype.selectBuilding = function(gameContext, buildingID) {
    if(buildingID < 0 || buildingID >= BUILDING_TYPE._COUNT) {
        return;
    }

    this.currentBuilding = buildingID;
}

EditorController.prototype.selectTool = function(gameContext, toolID) {
    switch(toolID) {
        case EditorController.TAB_TYPE.TILE: {
            this.currentTab = EditorController.TAB_TYPE.TILE;
            break;
        }
        case EditorController.TAB_TYPE.BUILDING: {
            this.currentTab = EditorController.TAB_TYPE.BUILDING;
            break;
        }
        case EditorController.TAB_TYPE.UNIT: {
            //Switch back to the red (default) faction if the unclaimed was used before.
            if(this.currentFaction === FACTION_TYPE._INVALID) {
                this.selectFaction(gameContext, FACTION_TYPE.RED);
            }

            break;
        }
    }
}

EditorController.prototype.selectFaction = function(gameContext, factionID) {
    const { typeRegistry } = gameContext;

    switch(factionID) {
        case FACTION_TYPE._INVALID: {
            this.currentColor = COLOR_TYPE.BUILDING;
            this.currentFaction = factionID;
            break;
        }
        case FACTION_TYPE.RED: 
        case FACTION_TYPE.BLUE:
        case FACTION_TYPE.YELLOW:
        case FACTION_TYPE.GREEN:
        case FACTION_TYPE.DARK_RED:
        case FACTION_TYPE.DARK_BLUE:
        case FACTION_TYPE.BRONZE:
        case FACTION_TYPE.DARK_BLUE: {
            const { color } = typeRegistry.getFactionType(factionID);

            this.currentColor = color;
            this.currentFaction = factionID;
            break;
        }
    }
} 

EditorController.prototype.loadArenaAssets = function(gameContext) {
    const { typeRegistry, spriteRegistry } = gameContext;
    const factions = [
        FACTION_TYPE.RED,
        FACTION_TYPE.BLUE,
        FACTION_TYPE.YELLOW,
        FACTION_TYPE.GREEN,
        FACTION_TYPE.DARK_RED,
        FACTION_TYPE.DARK_BLUE,
        FACTION_TYPE.BRONZE,
        FACTION_TYPE.DARK_GREEN
    ];

    const colors = [];

    for(const factionID of factions) {
        const { color } = typeRegistry.getFactionType(factionID);

        if(!colors.includes(color)) {
            colors.push(color);
        }
    }

    spriteRegistry.bufferBuildingSprites(gameContext, colors);
}

EditorController.prototype.scrollTool = function(gameContext, direction, gui) {
    switch(this.currentTab) {
        case EditorController.TAB_TYPE.TILE: {
                switch(direction) {
                    case Cursor.SCROLL.UP: {
                        gui.updateBrushSize(gameContext, 1);
                        break;
                    }
                    case Cursor.SCROLL.DOWN: {
                        gui.updateBrushSize(gameContext, -1);
                        break;
                    }
                }
            break;
        }
    }
}

EditorController.prototype.useTool = function(gameContext, tileX, tileY) {
    switch(this.currentTab) {
        case EditorController.TAB_TYPE.TILE: {
            let oldTargetLayer = this.editor.targetLayer;

            //If the eraser is enabled, then get the topmost tile!
            //TODO(neyn): make erase work for MANY tiles.
            if(this.editor.brush.id === TileManager.TILE_ID.EMPTY) {
                let tileFound = false;

                for(const layerId of BattalionMap.SEARCH_ORDER) {
                    const tileID =  this.editor.targetMap.getTile(layerId, tileX, tileY);

                    if(tileID !== TileManager.TILE_ID.EMPTY && tileID !== TileManager.TILE_ID.INVALID) {
                        this.editor.setTargetLayer(layerId);
                        tileFound = true;
                        break;
                    } 
                }
            }

            this.editor.paint(gameContext, tileX, tileY);

            if(oldTargetLayer !== this.editor.targetLayer) {
                this.editor.setTargetLayer(oldTargetLayer);
            }

            break;
        }
        default: {
            console.error("Unsupported ToolType!");
            break;
        }
    }
}

EditorController.prototype.resizeCurrentMap = function() {
    const worldMap = this.editor.targetMap;

    if(!worldMap) {
        console.warn(`GameMap cannot be undefined! Returning...`);
        return;
    }

    const parsedWidth = parseInt(prompt("MAP_WIDTH"));
    const parsedHeight = parseInt(prompt("MAP_HEIGHT"));
    const newWidth = clampValue(parsedWidth, EDITOR_MAX_TILE_COLUMNS, 1);
    const newHeight = clampValue(parsedHeight, EDITOR_MAX_TILE_ROWS, 1);

    worldMap.resize(newWidth, newHeight);

    this.editor.autofillMap();
}

EditorController.prototype.saveMap = function() {
    const worldMap = this.editor.targetMap;
    
    if(!worldMap) {
        return new PrettyJSON(4)
        .open()
        .writeLine("ERROR", "MAP NOT LOADED! USE CREATE OR LOAD!")
        .close()
        .download("map_error");
    }

    const layers = worldMap.encodeLayers();
    const buildings = this.buildingTool.saveBuildings();

    new PrettyJSON(4)
    .open()
    .writeLine("width", worldMap.width)
    .writeLine("height", worldMap.height)
    .writeList("buildings", buildings, PrettyJSON.LIST_TYPE.ARRAY)
    .writeLine("data", layers)
    .close()
    .download("map_" + worldMap.getID());
}

EditorController.prototype.createMap = function(gameContext) {
    const createNew = confirm("This will create and load a brand new map! Proceed?");

    if(createNew) {
        const worldMap = MapSystem.createEmptyMap(gameContext, EDITOR_DEFAULT_TILE_COLUMNS, EDITOR_DEFAULT_TILE_ROWS);

        this.editor.setTargetMap(worldMap);
        this.editor.autofillMap();
    }
}

EditorController.prototype.loadMap = async function(gameContext) {
    const { textRegistry, scenarioRegistry, world } = gameContext;
    const scenarioID = prompt(textRegistry.getSystemTranslation("EDITOR_LOAD_MAP"));
    const scenario = scenarioRegistry.getScenario(scenarioID);  

    if(!scenario) {
        const worldMap = MapSystem.createEmptyMap(gameContext, EDITOR_DEFAULT_TILE_COLUMNS, EDITOR_DEFAULT_TILE_ROWS);

        this.editor.setTargetMap(worldMap);
        this.editor.autofillMap();
        return;
    }

    const { buildings } = scenario;
    const worldMap = MapSystem.createMapFromScenario(scenario);

    for(let i = 0; i < buildings.length; i++) {
        this.buildingTool.createProxiesFromSnapshot(buildings[i]);
    }

    this.editor.setTargetMap(worldMap);
    world.setWorldMap(worldMap);
}

EditorController.prototype.removeMap = function() {
    this.editor.removeTargetMap();
}