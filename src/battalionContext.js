import { LANGUAGE, LAYER_TYPE, SPRITE_LAYER_TYPE, TILE_TYPE } from "./enums.js";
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
import { TextureLoader } from "./textureLoader.js";
import { Client } from "../engine/client/client.js";
import { World } from "../engine/world/world.js";
import { ContextManager } from "../engine/renderer/contextManager.js";
import { TextureRegistry } from "../engine/resources/texture/textureRegistry.js";
import { SpriteManager } from "../engine/sprite/spriteManager.js";
import { TileManager } from "../engine/tile/tileManager.js";
import { UIManager } from "../engine/ui/uiManager.js";
import { FontHandler } from "../engine/resources/font/fontHandler.js";
import { StateMachine } from "../engine/state/stateMachine.js";
import { TweenManager } from "../engine/tween/tweenManager.js";
import { getCursorTile } from "../engine/camera/contextHelper.js";
import { MusicHandler } from "./musicHandler.js";

export const BattalionContext = function(gTimer, gWindow) {
    this.timer = gTimer;
    this.gameWindow = gWindow;

    this.client = new Client();
    this.world = new World();
    this.contextManager = new ContextManager(window.innerWidth, window.innerHeight);
    this.textureRegistry = new TextureRegistry();
    this.spriteManager = new SpriteManager(this.textureRegistry);
    this.tileManager = new TileManager(TILE_TYPE._COUNT);
    this.uiManager = new UIManager();
    this.fonts = new FontHandler();
    this.states = new StateMachine(this);
    this.tweenManager = new TweenManager();

    this.musicHandler = new MusicHandler();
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
    this.textureLoader = new TextureLoader(this.textureRegistry);
    this.debugMode = false;
}

BattalionContext.STATE = {
    STORY: "STORY",
    ARENA: "ARENA",
    MAIN_MENU: "MAIN_MENU",
    MAP_EDITOR: "MAP_EDITOR"
};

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

BattalionContext.prototype.exit = function() {
    this.client.exit();
    this.world.exit();
    this.contextManager.exit();
    this.spriteManager.exit();
    this.uiManager.exit();
    this.tweenManager.exit();
    this.teamManager.exit();
    this.spriteRegistry.exit(this);
    this.missionManager.exit();
    this.debugMode = false;
    this.actionRouter.toSingleplayer();
    this.textRegistry.exit();
    this.eventRegistry.exit();
    this.dialogueHandler.exit();
    this.textureLoader.exit();
    this.musicHandler.reset();
}

BattalionContext.prototype.getTileAtCursor = function() {
    return getCursorTile(this.client.cursor, this.contextManager);
}