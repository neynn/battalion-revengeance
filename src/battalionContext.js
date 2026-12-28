import { ClientGameContext } from "../engine/clientGameContext.js";
import { LANGUAGE, LAYER_TYPE, SPRITE_LAYER_TYPE } from "./enums.js";
import { MainMenuState } from "./states/mainMenu/mainMenu.js";
import { MapEditorState } from "./states/mapEditor/mapEditorState.js";
import { StoryState } from "./states/story/story.js";
import { TeamManager } from "./team/teamManager.js";
import { TypeRegistry } from "./type/typeRegistry.js";
import { ArenaState } from "./states/arena/arena.js";
import { createTileShapes, registerActionVTables, registerClientActions } from "./systems/register.js";
import { UIData } from "./ui/uiData.js";
import { MissionManager } from "./mission/missionManager.js";
import { ScenarioRegistry } from "./scenario/scenarioRegistry.js";
import { SoundRegistry } from "./registry/soundRegistry.js";
import { SpriteRegistry } from "./registry/spriteRegistry.js";
import { TextRegistry } from "./registry/textRegistry.js";
import { BrevRouter } from "./action/brevRouter.js";
import { MapInspector } from "./map/mapInspector.js";
import { BrevEventManager } from "./event/brevEventManager.js";
import { DialogueHandler } from "./dialogue/dialogueHandler.js";

export const BattalionContext = function(gTimer, gWindow) {
    ClientGameContext.call(this, gTimer, gWindow);

    this.eventRegistry = new BrevEventManager();
    this.mapInspector = new MapInspector();
    this.typeRegistry = new TypeRegistry();
    this.teamManager = new TeamManager();
    this.actionRouter = new BrevRouter();
    this.soundRegistry = new SoundRegistry();
    this.spriteRegistry = new SpriteRegistry();
    this.textRegistry = new TextRegistry();
    this.missionManager = new MissionManager();
    this.scenarioRegistry = new ScenarioRegistry();
    this.dialogueHandler = new DialogueHandler();
    this.uiData = new UIData(this.textureRegistry);
    this.debugMode = false;
}

BattalionContext.STATE = {
    STORY: "STORY",
    ARENA: "ARENA",
    MAIN_MENU: "MAIN_MENU",
    MAP_EDITOR: "MAP_EDITOR"
};

BattalionContext.prototype = Object.create(ClientGameContext.prototype);
BattalionContext.prototype.constructor = BattalionContext;

BattalionContext.prototype.init = function(resources) {
    this.textureRegistry.createTextures(resources.spriteTextures);
    this.textureRegistry.createTextures(resources.gui);
    this.textureRegistry.createTextures(resources.tileTextures);
    this.tileManager.createTileAnimations(this.textureRegistry, resources.tiles);
    this.tileManager.enableAllAnimations();
    createTileShapes(this);

    this.spriteManager.load(resources.sprites);
    this.uiManager.load(resources.layouts);
    this.fonts.load(resources.fonts);
    this.client.musicPlayer.load(resources.music, resources.playlists);
    this.client.soundPlayer.load(resources.sounds);
    this.client.socket.load(resources.network.socket);
    this.client.router.load(resources.keybinds);
    this.textRegistry.load(resources.languages);
    this.missionManager.load(resources);
    this.spriteManager.initLayers(SPRITE_LAYER_TYPE._COUNT);
    this.typeRegistry.load(resources);
    this.scenarioRegistry.load(this, resources.scenarioTypes);
    this.uiData.load();

    registerActionVTables(this);
    registerClientActions(this);

    this.soundRegistry.registerUnitSounds(this, resources.entityTypes);
    this.spriteRegistry.registerEntitySprites(this, resources.entityTypes);
    this.spriteRegistry.registerBuildingSprites(this, resources.buildingTypes);
    this.textRegistry.selectLanguage(LANGUAGE.ENGLISH);

    this.states.addState(BattalionContext.STATE.MAIN_MENU, new MainMenuState());
    this.states.addState(BattalionContext.STATE.MAP_EDITOR, new MapEditorState());
    this.states.addState(BattalionContext.STATE.ARENA, new ArenaState());
    this.states.addState(BattalionContext.STATE.STORY, new StoryState());
    this.states.setNextState(this, BattalionContext.STATE.MAIN_MENU);
}

BattalionContext.prototype.onExit = function() {
    this.teamManager.exit();
    this.spriteRegistry.exit(this);
    this.missionManager.exit();
    this.debugMode = false;
    this.actionRouter.toSingleplayer();
    this.textRegistry.exit();
    this.eventRegistry.exit();
    this.dialogueHandler.exit();
}