import { COMMANDER_TYPE, COMPONENT_TYPE, FACTION_TYPE, LOADER_RULE, OBJECTIVE_TYPE, COLOR_TYPE, SHOP_TYPE } from "../enums.js";
import { BattalionMap } from "../map/battalionMap.js";

import { StoryActor } from "../actors/storyActor.js";
import { BattalionActor } from "../actors/battalionActor.js";
import { Player } from "../actors/player.js";
import { ServerActor } from "../actors/serverActor.js";
import { Spectator } from "../actors/spectator.js";

import { PlayUI } from "../ui/contexts/playUI.js";

import { createPlayCamera } from "../systems/camera.js";

import { DialogueComponent } from "../event/components/dialogue.js";
import { ExplodeTileComponent } from "../event/components/explodeTile.js";
import { SpawnComponent } from "../event/components/spawn.js";
import { PlaySoundComponent } from "../event/components/playSound.js";
import { PlaySpriteComponent } from "../event/components/playSprite.js";

import { TeamManager } from "../team/teamManager.js";
import { ScenarioModel } from "./scenarioModel.js";
import { BrevEventTrigger } from "../event/brevEventTrigger.js";
import { WorldEvent } from "../../engine/world/event/worldEvent.js";
import { PauseComponent } from "../event/components/pause.js";

/**
 * Overrides the specific color for teamID
 * This allows a max of 8 custom colors per match.
 * 
 * @param {*} gameContext 
 * @param {number} teamID 
 * @param {*} colorMap 
 * @returns 
 */
const overrideColor = function(gameContext, teamID, colorMap) {
    const { typeRegistry } = gameContext;
    const colorID = COLOR_TYPE.CUSTOM_1 + teamID;

    if(colorID >= COLOR_TYPE.CUSTOM_1 && colorID <= COLOR_TYPE.CUSTOM_8) {
        const colorType = typeRegistry.getColorType(colorID);

        colorType.reset();
        colorType.loadCustom(colorMap);
    }

    return colorID;
}

const createSimulationComponent = function(type, data) {
    switch(type) {
        case COMPONENT_TYPE.EXPLODE_TILE: return new ExplodeTileComponent(data);
        case COMPONENT_TYPE.SPAWN_ENTITY: return new SpawnComponent(data);
        default: return null;
    }
}

const createEffectComponent = function(type, data) {
    switch(type) {
        case COMPONENT_TYPE.PLAY_SOUND: return new PlaySoundComponent(data);
        case COMPONENT_TYPE.PLAY_SPRITE: return new PlaySpriteComponent(data);
        case COMPONENT_TYPE.DIALOGUE: return new DialogueComponent(data);
        case COMPONENT_TYPE.PAUSE: return new PauseComponent(data);
        default: return null;
    }
}

/**
 * 
 * @param {BattalionMap} worldMap 
 * @param {ScenarioModel} scenario 
 */
export const ScenarioLoader = function(worldMap, scenario) {
    this.rules = LOADER_RULE.NONE;
    this.worldMap = worldMap;
    this.scenario = scenario;
}

ScenarioLoader.prototype.localizeTiles = function() {
    for(let i = 0; i < this.scenario.localization.length; i++) {
        const { tileX, tileY, name, desc } = this.scenario.localization[i];

        this.worldMap.localizeTile(tileX, tileY, name, desc);
    }
}

ScenarioLoader.prototype.createMinesFromSnapshots = function(gameContext, snapshots) {
    for(const snapshot of snapshots) {
        const { type, tileX, tileY } = snapshot;
        const mine = this.worldMap.createMine(gameContext, type, tileX, tileY);

        mine.load(snapshot);
    }
}

ScenarioLoader.prototype.createDefaultMines = function(gameContext) {
    const { typeRegistry } = gameContext;

    for(const mine of this.scenario.mines) {
        const { x, y, team, type, isVisible } = mine;
        const { category } = typeRegistry.getMineType(type);

        if(this.worldMap.isMinePlaceable(gameContext, x, y, category)) {
            const mineObject = this.worldMap.createMine(gameContext, type, x, y);

            if(isVisible) {
                mineObject.show();
            }

            mineObject.teamID = team;
        }
    }
}

ScenarioLoader.prototype.createDefaultBuildings = function(gameContext) {
    for(const snapshot of this.scenario.buildings) {
        const { type, tileX, tileY } = snapshot;
        const building = this.worldMap.createBuilding(gameContext, type, tileX, tileY);

        building.load(snapshot);
    }
}

ScenarioLoader.prototype.createEventComponents = function(gameContext, event, simulation, effects) {
    if(this.rules & LOADER_RULE.CREATE_EVENT_SIMULATION) {
        for(const { type, data } of simulation) {
            const component = createSimulationComponent(type, data);

            if(component) {
                event.addSimulation(component);
            }
        }
    }

    if(this.rules & LOADER_RULE.CREATE_EVENT_EFFECTS) {
        for(const { type, data } of effects) {
            const component = createEffectComponent(type, data);

            if(component) {
                event.addEffect(component);
            }
        }
    }
}

ScenarioLoader.prototype.createDefaultWorldEvents = function(gameContext) {
    const { eventRegistry } = gameContext;

    for(let i = 0; i < this.scenario.events.length; i++) {
        const { id, triggers, simulation, effects } = this.scenario.events[i];
        const event = new WorldEvent(id);

        this.createEventComponents(gameContext, event, simulation, effects);

        for(const { type, value } of triggers) {
            const trigger = new BrevEventTrigger();

            trigger.type = type;
            trigger.value = value;
            event.triggers.push(trigger);
        }

        eventRegistry.events.push(event);
    }
}

ScenarioLoader.prototype.createServerActor = function(gameContext, teamID, clientID) {
    const { world } = gameContext;
    const { actorManager } = world;
    const actorID = actorManager.getNextID();
    const actor = new ServerActor(actorID);

    actorManager.addActor(actor);
    actor.setTeam(teamID);
    actor.clientID = clientID;
}

ScenarioLoader.prototype.createActor = function(gameContext, teamID) {
    const { world } = gameContext;
    const { actorManager } = world;
    const actorID = actorManager.getNextID();
    const actor = new StoryActor(actorID);

    actorManager.addActor(actor);
    actor.setTeam(teamID);
}

ScenarioLoader.prototype.createPlayer = function(gameContext, teamID) {
    const { world } = gameContext;
    const { actorManager } = world;
    const context = createPlayCamera(gameContext);
    const actorID = actorManager.getNextID();
    const playUI = new PlayUI(context);
    const actor = new Player(actorID, context.renderer);

    playUI.load(gameContext);
    actorManager.addActor(actor);
    actor.setTeam(teamID);
    actor.load(gameContext);
    actor.states.setNextState(gameContext, Player.STATE.IDLE);
}

ScenarioLoader.prototype.createSpectator = function(gameContext) {
    const { world } = gameContext;
    const { actorManager } = world;
    const context = createPlayCamera(gameContext);
    const actorID = actorManager.getNextID();
    const playUI = new PlayUI(context);
    const actor = new Spectator(actorID, context.renderer);

    playUI.load(gameContext);
    actorManager.addActor(actor);
    actor.load(gameContext);
}

ScenarioLoader.prototype.createDefaultTeams = function(gameContext, overrides) {
    const { teamManager } = gameContext;

    for(let i = 0; i < this.scenario.teams.length; i++) {
        const { id, cash, commander, faction, objectives } = this.scenario.teams[i];
        const team = teamManager.reserveTeam(id);

        if(!team) {
            //TODO: Should be checked by ScenarioLoader.
            continue;
        }

        team.cash = cash;
        team.commander = commander;
        team.loadAsFaction(gameContext, faction);

        //Most game modes have objectives, except custom PvP.
        if(this.rules & LOADER_RULE.LOAD_OBJECTIVES) {
            for(const objectiveID of objectives) {
                //Should never be null. Invariant.
                const objective = this.scenario.createObjective(objectiveID);

                objective.id = objectiveID;
                team.addObjective(objective);
            }
        }
    }

    //When allies are fixed, the map determines them.
    if(this.rules & LOADER_RULE.FIXED_ALLIES) {
        for(let i = 0; i < this.scenario.alliances.length; i++) {
            teamManager.loadAlliance(this.scenario.alliances[i]);
        }
    }

    for(const teamID of this.scenario.order) {
        teamManager.activateTeam(teamID);
    }

    for(const override of overrides) {
        const { team, color, name, allies } = override;
        const teamObject = teamManager.getTeam(team);

        if(teamObject) {
            teamObject.customName = name;

            if(this.rules & LOADER_RULE.CUSTOM_COLOR) {
                if(color !== null) {
                    const colorID = overrideColor(gameContext, team, color);

                    teamObject.color = colorID;
                }
            }

            //In dynamic PvP games, the allies are set by the overrides.
            if(!(this.rules & LOADER_RULE.FIXED_ALLIES)) {
                //TODO(neyn): Implement this!
            }
        }
    }
}