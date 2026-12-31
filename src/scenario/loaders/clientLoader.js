import { Cursor } from "../../../engine/client/cursor/cursor.js";
import { MOUSE_BUTTON, SCROLL_DIRECTION } from "../../../engine/client/input_constants.js";
import { TILE_HEIGHT, TILE_WIDTH } from "../../../engine/engine_constants.js";
import { Scroller } from "../../../engine/util/scroller.js";
import { unpackEntitySnapshot } from "../../action/packer_constants.js";
import { BattalionRenderer2D } from "../../camera/battalionRenderer2D.js";
import { LOADER_RULE } from "../../enums.js";
import { createEntitySnapshot } from "../../snapshot/entitySnapshot.js";
import { createClientEntityObject } from "../../systems/spawn.js";
import { TeamManager } from "../../team/teamManager.js";
import { PlayUI } from "../../ui/contexts/playUI.js";
import { ScenarioLoader } from "../scenarioLoader.js";

const addZoom = function(gameContext, cContext) {
    const { client } = gameContext;
    const { cursor } = client;
    const scaleFactors = new Scroller(1);

    scaleFactors.setValues([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 10]);
    cursor.events.on(Cursor.EVENT.SCROLL, ({ direction }) => {
        let scale = 1;

        switch(direction) {
            case SCROLL_DIRECTION.UP: {
                scale = scaleFactors.scroll(1);
                break;
            }
            case SCROLL_DIRECTION.DOWN: {
                scale = scaleFactors.scroll(-1);
                break;
            }
        }

        //TODO: Maybe memory leak, because context is kept on heap.
        cContext.setScale(scale);
    });
}

export const ClientScenarioLoader = function(worldMap, scenario) {
    ScenarioLoader.call(this, worldMap, scenario);

    this.prelogue = scenario.prelogue;
    this.postlogue = scenario.postlogue;
    this.defeat = scenario.defeat;
    this.clientTeam = scenario.client;
}

ClientScenarioLoader.prototype = Object.create(ScenarioLoader.prototype);
ClientScenarioLoader.prototype.constructor = ClientScenarioLoader;

ClientScenarioLoader.prototype.createBuildingSprites = function(gameContext) {
    const { spriteRegistry } = gameContext;

    for(const building of this.worldMap.buildings) {
        spriteRegistry.createBuildingSprite(gameContext, building);
    }
}

ClientScenarioLoader.prototype.createActors = function(gameContext) {
    const { teamManager, contextManager, spriteRegistry } = gameContext;
    const context = contextManager.createContext();
    const battalionRenderer = new BattalionRenderer2D();
    const playUI = new PlayUI(context);

    battalionRenderer.usePerspectives = true;
    context.renderer = battalionRenderer;
    context.camera.bindViewport();
    context.camera.setTileSize(TILE_WIDTH, TILE_HEIGHT);

    context.setDragButton(MOUSE_BUTTON.LEFT);
    context.enableBuffer();
    //context.enableAutoCenter(); -> Done in PlayUI!
    context.fixBuffer(560, 560);
    context.setScale(1);
    context.forceReload();

    addZoom(gameContext, context);

    playUI.load(gameContext);

    if(this.rules & LOADER_RULE.ALLOW_SPECTATOR) {
        //If no client team is found, assume they're a spectator.
        if(this.clientTeam === TeamManager.INVALID_ID) {
            this.createSpectator(gameContext, battalionRenderer);
        }
    }

    teamManager.forEachTeam((team) => {
        const { id } = team;

        if(id === this.clientTeam) {
            //Each client SHOULD have a team.
            //If not, the client camera renders with no perspective.
            this.createPlayer(gameContext, id, battalionRenderer);
        } else {
            this.createActor(gameContext, id);
        }
    });
    
    spriteRegistry.bufferBuildingSpritesForScenarioStart(gameContext, this.scenario.buildings);
}

ClientScenarioLoader.prototype.loadScenarioText = function(gameContext) {
    const { textRegistry } = gameContext;

    this.localizeTiles();
    
    textRegistry.clearScenarioText();
    textRegistry.registerScenarioText(this.scenario.text);
}

ClientScenarioLoader.prototype.createEntities = function(gameContext) {
    const { world } = gameContext;
    const { entityManager } = world;

    for(const config of this.scenario.entities) {
        const entityID = entityManager.getNextID();
        const entity = createClientEntityObject(gameContext, entityID, config);

        if(entity) {
            //...
        }
    }
}

ClientScenarioLoader.prototype.loadMusic = function(gameContext) {
    const { musicHandler } = gameContext;
        
    if(this.scenario.playlist) {
        musicHandler.usesCustomMusic = true;
        musicHandler.customPlaylist = this.scenario.playlist;
    } else if(this.scenario.music) {
        musicHandler.usesCustomMusic = true;
        musicHandler.customPlaylist = this.scenario.music;
    }
}

ClientScenarioLoader.prototype.unpackTotalEntityBuffer = function(gameContext, entities) {
    const view = new DataView(entities);
    const count = view.getUint16(0, true);
    let byteOffset = 2;

    for(let i = 0; i < count; i++) {
        const entityID = view.getInt16(byteOffset, true);
        const snapshot = createEntitySnapshot();

        byteOffset = unpackEntitySnapshot(snapshot, view, byteOffset + 2);

        createClientEntityObject(gameContext, entityID, snapshot);
    }
}

//This is LIKE a saved match but with some differences.
//Team loading is similar.
ClientScenarioLoader.prototype.createServerMatch = function(gameContext, snapshot, overrides) {
    const { dialogueHandler, teamManager } = gameContext;
    const { turn, entities, teams } = snapshot;
    //TODO(neyn): Colors to team overrides!

    this.rules |= LOADER_RULE.ALLOW_SPECTATOR;
    this.rules |= LOADER_RULE.CUSTOM_COLOR;
    this.rules |= LOADER_RULE.CREATE_EVENT_EFFECTS;

    this.createDefaultTeams(gameContext, overrides);
    this.createActors(gameContext);

    for(const teamSnapshot of teams) {
        teamManager.loadTeamSnapshot(teamSnapshot);
    }

    this.unpackTotalEntityBuffer(gameContext, entities);
    this.createDefaultMines(gameContext);
    this.createDefaultBuildings(gameContext);
    this.createBuildingSprites(gameContext);
    this.loadMusic(gameContext);
    this.createDefaultWorldEvents(gameContext);

    dialogueHandler.loadMapDialogue(this.prelogue, this.postlogue, this.defeat);

    //IMPORTANT! Remove the losers first before loading in the turn snapshot!
    //We can do this because this is deterministic!
    teamManager.removeLosers();
    teamManager.loadTurnSnapshot(turn);
    teamManager.updateActor(gameContext);

    this.loadScenarioText(gameContext);
}

ClientScenarioLoader.prototype.createSavedMatch = function(gameContext, snapshot, overrides) {
    const { world, dialogueHandler, teamManager, eventRegistry } = gameContext;
    const { entityManager } = world;
    const { turn, events, data, entities, teams, mines, buildings, climate } = snapshot;

    this.rules |= LOADER_RULE.FIXED_ALLIES;
    this.rules |= LOADER_RULE.LOAD_OBJECTIVES;
    this.rules |= LOADER_RULE.CUSTOM_COLOR;
    this.rules |= LOADER_RULE.CREATE_EVENT_EFFECTS;
    this.rules |= LOADER_RULE.CREATE_EVENT_SIMULATION;

    this.worldMap.climate = climate;
    this.worldMap.decodeLayers(data);

    this.createDefaultTeams(gameContext, overrides);
    this.createActors(gameContext);

    for(const teamSnapshot of teams) {
        teamManager.loadTeamSnapshot(teamSnapshot);
    }

    this.createDefaultBuildings(gameContext);
    this.createMinesFromSnapshots(gameContext, mines);

    for(const snapshot of buildings) {
        const { tileX, tileY } = snapshot;
        const building = this.worldMap.getBuilding(tileX, tileY);

        if(building) {
            building.load(snapshot);
        }
    }

    for(const blob of entities) {
        const nextID = entityManager.getNextID();

        createClientEntityObject(gameContext, nextID, blob);
    }

    this.loadMusic(gameContext);
    this.createDefaultWorldEvents(gameContext);
    this.createBuildingSprites(gameContext);

    eventRegistry.loadCompletedEvents(events);
    dialogueHandler.loadMapDialogue(this.prelogue, this.postlogue, this.defeat);

    //IMPORTANT! Remove the losers first before loading in the turn snapshot!
    //We can do this because this is deterministic!
    teamManager.removeLosers();
    teamManager.loadTurnSnapshot(turn);
    teamManager.updateActor(gameContext);

    this.loadScenarioText(gameContext);
}

ClientScenarioLoader.prototype.createDefaultMatch = function(gameContext, overrides) {
    const { dialogueHandler } = gameContext;

    this.rules |= LOADER_RULE.FIXED_ALLIES;
    this.rules |= LOADER_RULE.LOAD_OBJECTIVES;
    this.rules |= LOADER_RULE.CUSTOM_COLOR;
    this.rules |= LOADER_RULE.CREATE_EVENT_EFFECTS;
    this.rules |= LOADER_RULE.CREATE_EVENT_SIMULATION;

    if(this.scenario.doShuffle) {
        this.worldMap.shuffleTiles(gameContext);
    }

    this.createDefaultTeams(gameContext, overrides);
    this.createActors(gameContext);
    this.createEntities(gameContext);
    this.createDefaultBuildings(gameContext);
    this.createBuildingSprites(gameContext);
    this.createDefaultMines(gameContext);
    this.loadMusic(gameContext);
    this.createDefaultWorldEvents(gameContext);
    this.loadScenarioText(gameContext);

    dialogueHandler.loadMapDialogue(this.prelogue, this.postlogue, this.defeat);
}