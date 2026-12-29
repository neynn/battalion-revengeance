import { WorldMap } from "../../engine/map/worldMap.js";
import { WorldEvent } from "../../engine/world/event/worldEvent.js";
import { MAX_TEAMS } from "../constants.js";
import { DialogueEntry } from "../dialogue/dialogueEntry.js";
import { BattalionEntity } from "../entity/battalionEntity.js";
import { Mine } from "../entity/mine.js";
import { BUILDING_TYPE, CLIMATE_TYPE, COMMANDER_TYPE, COMPONENT_TYPE, DIRECTION, ENTITY_TYPE, EVENT_TRIGGER_TYPE, FACTION_TYPE, JAMMER_FLAG, MINE_TYPE, OBJECTIVE_TYPE, SHOP_TYPE, TILE_TYPE, TRAIT_TYPE } from "../enums.js";
import { TextRegistry } from "../registry/textRegistry.js";
import { createBuildingSnapshot } from "../snapshot/buildingSnapshot.js";
import { createEntitySnapshot } from "../snapshot/entitySnapshot.js";
import { createMineSnapshot } from "../snapshot/mineSnapshot.js";
import { Objective } from "../team/objective/objective.js";
import { TeamManager } from "../team/teamManager.js";
import { ScenarioModel } from "./scenarioModel.js";

export const ScenarioModelParser = function() {
    this.nextID = 0;
    this.objectiveCache = new Map();
    this.idCache = new Map();
    this.textCache = new Map();
    this.teamCache = new Map();
    this.reservedTeams = new Uint8Array(MAX_TEAMS);
}

ScenarioModelParser.prototype.getObjectiveID = function(name) {
    const objectiveID = this.objectiveCache.get(name);

    if(objectiveID === undefined) {
        return Objective.INVALID_ID;
    }

    return objectiveID;
}

ScenarioModelParser.prototype.getCustomID = function(name) {
    const customID = this.idCache.get(name);
    
    if(customID === undefined) {
        return ScenarioModel.INVALID_CUSTOM_ID;
    }

    return customID;
}

ScenarioModelParser.prototype.getTeamID = function(name) {
    let teamID = TeamManager.INVALID_ID;

    if(name !== null) {
        if(this.teamCache.has(name)) {
            teamID = this.teamCache.get(name);
        }
    }

    return teamID;
}

ScenarioModelParser.prototype.getTextID = function(name) {
    let textID = TextRegistry.INVALID_ID;

    if(name !== null) {
        if(this.textCache.has(name)) {
            textID = this.textCache.get(name);
        }
    }

    return textID;
}

ScenarioModelParser.prototype.reset = function() {
    this.nextID = 0;
    this.objectiveCache.clear();
    this.teamCache.clear();
    this.textCache.clear();
    this.idCache.clear();
    this.reservedTeams.fill(0);
}

ScenarioModelParser.prototype.createDialogueEntry = function(config) {
    const {
        narrator = null,
        text = null,
        voice = null
    } = config;

    const dialogueEntry = new DialogueEntry();
    const narratorType = COMMANDER_TYPE[narrator] ?? COMMANDER_TYPE.NONE;
    const textID = this.getTextID(text);

    dialogueEntry.narrator = narratorType;
    dialogueEntry.text = textID;
    dialogueEntry.voice = voice;

    return dialogueEntry;
}

ScenarioModelParser.prototype.createEntitySnapshotFromJSON = function(gameContext, config) {
    const { typeRegistry } = gameContext;
    const {
        id = null,
        name = null,
        desc = null,
        team = null,
        type = null,
        direction = null,
        cargo = null,
        stealth = false,
        disableShop = false,
        health = -1,
        x = -1,
        y = -1,
        cash = 0,
        shop = null
    } = config;

    const snapshot = createEntitySnapshot();
    const typeID = ENTITY_TYPE[type] ?? ENTITY_TYPE._INVALID;
    const entityType = typeRegistry.getEntityType(typeID);

    snapshot.id = this.getCustomID(id);
    snapshot.name = this.getTextID(name);
    snapshot.desc = this.getTextID(desc);
    snapshot.teamID = this.getTeamID(team);
    snapshot.transport = ENTITY_TYPE[cargo] ?? ENTITY_TYPE._INVALID;
    snapshot.direction = DIRECTION[direction] ?? DIRECTION.EAST;
    snapshot.type = typeID;
    snapshot.health = entityType.health;
    snapshot.tileX = x;
    snapshot.tileY = y;
    snapshot.cash = cash;
    
    if(!disableShop) {
        //If no shop or an invalid one is given, then use the default shop.
        const shopType = SHOP_TYPE[shop] ?? SHOP_TYPE.NONE;

        if(shopType !== SHOP_TYPE.NONE) {
            snapshot.shop = shopType;
        } else {
            snapshot.shop = entityType.shop;
        }
    }

    if(health > 0) {
        snapshot.health = health;
    }

    if(stealth && entityType.hasTrait(TRAIT_TYPE.STEALTH)) {
        snapshot.flags |= BattalionEntity.FLAG.IS_CLOAKED;

        if(entityType.hasTrait(TRAIT_TYPE.SUBMERGED)) {
            snapshot.flags |= BattalionEntity.FLAG.IS_SUBMERGED;
        }
    }

    return snapshot;
}

/**
 * 
 * @param {ScenarioModel} model 
 * @param {*} json 
 */
ScenarioModelParser.prototype.parseModelFromJSON = function(gameContext, model, json) {
    const client = json["client"] ?? null;
    const teams = json["teams"] ?? {};
    const entities = json["entities"] ?? [];
    const mines = json["mines"] ?? [];
    const buildings = json["buildings"] ?? [];
    const prelogue = json["prelogue"] ?? [];
    const postlogue = json["postlogue"] ?? [];
    const defeat = json["defeat"] ?? [];
    const events = json["events"] ?? {};
    const localization = json["localization"] ?? [];
    const alliances = json["alliances"] ?? [];
    const objectives = json["objectives"] ?? {};
    const text = json["text"] ?? {};
    const maxPlayers = json["maxPlayers"] ?? 0;
    const width = json["width"] ?? 0;
    const height = json["height"] ?? 0;
    const data = json["data"] ?? [];
    const climate = json["climate"] ?? null;
    const version = json["version"] ?? 0;
    const scriptID = json["script_id"] ?? {};
    const order = json["order"] ?? [];
    const doShuffle = json["doShuffle"] ?? true;

    model.doShuffle = doShuffle;
    model.mapWidth = width;
    model.mapHeight = height;
    model.mapData = data;
    model.maxPlayers = maxPlayers;
    model.climate = CLIMATE_TYPE[climate] ?? CLIMATE_TYPE.TEMPERATE;

    if(json["music"]) {
        model.music = json["music"];
    }

    if(json["playlist"]) {
        model.playlist = json["playlist"];
    }

    for(const textName in text) {
        const {
            id = -1,
            translations = {}
        } = text[textName];

        if(id < 0 || id > 0x7fff) {
            console.error("TextID exceeds bounds!");
            continue;
        }

        this.textCache.set(textName, id);

        model.text.push({
            "id": id,
            "translations": translations
        });
    }
    
    //TODO: Find copies! Check bounds!
    for(const scriptedName in scriptID) {
        const scriptedID = scriptID[scriptedName];

        if(scriptedID < 0 || scriptedID > 0x7fff) {
            console.error("ScriptedID exceeds bounds!");
            continue;  
        }

        this.idCache.set(scriptedName, scriptedID);
    }

    for(const objectiveName in objectives) {
        const config = objectives[objectiveName];
        const type = OBJECTIVE_TYPE[config.type] ?? OBJECTIVE_TYPE.NONE;
        const objectiveID = config["id"] ?? Objective.INVALID_ID;
        let data = null;

        if(objectiveID < 0 || objectiveID > 0x7fff) {
            console.error("ObjectiveID exceeds bounds!");
            continue;
        }

        switch(type) {
            case OBJECTIVE_TYPE.DEFEAT: {
                const customID = this.getCustomID(config.target);

                if(customID !== ScenarioModel.INVALID_CUSTOM_ID) {
                    data = {
                        "targetID": customID
                    };
                }

                break;
            }
            case OBJECTIVE_TYPE.PROTECT: {
                data = {
                    "targets": []
                };

                for(const targetName of config.targets) {
                    const customID = this.getCustomID(targetName);

                    if(customID !== ScenarioModel.INVALID_CUSTOM_ID) {
                        data.targets.push(customID);
                    }
                }

                break;
            }
            case OBJECTIVE_TYPE.CAPTURE: {
                data = {
                    "tiles": []
                };

                for(const { x = WorldMap.OUT_OF_BOUNDS, y = WorldMap.OUT_OF_BOUNDS } of config.tiles) {
                    data.tiles.push({
                        "tileX": x,
                        "tileY": y
                    });
                }

                break;
            }
            case OBJECTIVE_TYPE.DEFEND: {
                data = {
                    "tiles": []
                };

                for(const { x = WorldMap.OUT_OF_BOUNDS, y = WorldMap.OUT_OF_BOUNDS } of config.tiles) {
                    data.tiles.push({
                        "tileX": x,
                        "tileY": y
                    });
                } 

                break;
            }
            case OBJECTIVE_TYPE.SURVIVE: {
                data = {
                    "turn": 0
                };

                data.turn = config.turn ?? 0;

                break;
            }
            case OBJECTIVE_TYPE.TIME_LIMIT: {
                data = {
                    "turn": 0
                };

                data.turn = config.turn ?? 0;

                break;
            }
        }

        if(data === null) {
            console.error("ObjectiveData could not be generated!");
            continue;
        }

        this.objectiveCache.set(objectiveName, objectiveID);

        model.objectives.push({
            "id": objectiveID,
            "type": type,
            "data": data
        });
    }

    for(const teamName in teams) {
        const {
            id = -1,
            cash = 0,
            commander = null,
            faction = null,
            objectives = []
        } = teams[teamName];

        if(id < 0 || id >= MAX_TEAMS) {
            console.error("TeamID exceeds bounds!");
            continue;
        }

        if(this.reservedTeams[id] !== 0) {
            console.error("TeamID was already reserved!");
            continue;
        }

        //Reserves teamID so it cannot accidentally be re-assigned.
        this.reservedTeams[id] = 1;
        this.teamCache.set(teamName, id);

        const objectiveList = [];

        for(const objectiveName of objectives) {
            const objectiveID = this.getObjectiveID(objectiveName);

            if(objectiveID !== Objective.INVALID_ID) {
                objectiveList.push(objectiveID);
            }
        }

        model.teams.push({
            "id": id,
            "cash": cash,
            "commander": COMMANDER_TYPE[commander] ?? COMMANDER_TYPE.NONE,
            "faction": FACTION_TYPE[faction] ?? FACTION_TYPE.RED,
            "objectives": objectiveList
        });
    }

    model.client = this.getTeamID(client);

    this.reservedTeams.fill(0);

    for(const teamName of order) {
        const teamID = this.getTeamID(teamName);

        if(teamID === TeamManager.INVALID_ID) {
            console.error("TeamID is invalid!");
            continue;
        }

        if(this.reservedTeams[teamID] !== 0) {
            console.error("TeamID was already put in order!");
            continue;
        }

        this.reservedTeams[teamID] = 1;

        model.order.push(teamID);
    }

    this.reservedTeams.fill(0);

    for(let i = 0; i < alliances.length; i++) {
        const alliance = alliances[i];
        const mAlliance = [];

        for(let j = 0; j < alliance.length; j++) {
            const teamName = alliance[j];
            const teamID = this.getTeamID(teamName);

            if(teamID !== TeamManager.INVALID_ID && this.reservedTeams[teamID] !== 1) {
                mAlliance.push(teamID);
                this.reservedTeams[teamID] = 1;
            }
        }

        if(mAlliance.length > 1) {
            model.alliances.push(mAlliance);
        }
    }
 
    for(let i = 0; i < buildings.length; i++) {
        const {
            id = null,
            name = null,
            desc = null,
            x = -1,
            y = -1,
            team = null,
            shop = null,
            type = null
        } = buildings[i];
        const snapshot = createBuildingSnapshot();

        snapshot.tileX = x;
        snapshot.tileY = y;
        snapshot.id = this.getCustomID(id);
        snapshot.name = this.getTextID(name);
        snapshot.desc = this.getTextID(desc);
        snapshot.shop = SHOP_TYPE[shop] ?? SHOP_TYPE.NONE;
        snapshot.teamID = this.getTeamID(team);
        snapshot.type = BUILDING_TYPE[type] ?? BUILDING_TYPE.COMMAND_CENTER;

        model.buildings.push(snapshot);
    }

    for(let i = 0; i < mines.length; i++) {
        const {
            x = -1,
            y = -1,
            team = null,
            type = null,
            visible = false
        } = mines[i];

        const snapshot = createMineSnapshot();

        snapshot.tileX = x;
        snapshot.tileY = y;
        snapshot.teamID = this.getTeamID(team);
        snapshot.type = MINE_TYPE[type] ?? MINE_TYPE.LAND;

        if(!visible) {
            snapshot.flags |= Mine.FLAG.HIDDEN;
        }

        model.mines.push(snapshot);
    }

    for(let i = 0; i < prelogue.length; i++) {
        const entry = this.createDialogueEntry(prelogue[i]);

        model.prelogue.push(entry);
    }

    for(let i = 0; i < postlogue.length; i++) {
        const entry = this.createDialogueEntry(postlogue[i]);

        model.postlogue.push(entry);
    }

    for(let i = 0; i < defeat.length; i++) {
        const entry = this.createDialogueEntry(defeat[i]);

        model.defeat.push(entry);
    }

    for(let i = 0; i < entities.length; i++) {
        const entry = this.createEntitySnapshotFromJSON(gameContext, entities[i]);

        model.entities.push(entry);
    }

    for(let i = 0; i < localization.length; i++) {
        const { x = -1, y = -1, name = null, desc = null } = localization[i];
        const nameID = this.getTextID(name);
        const descID = this.getTextID(desc);

        model.localization.push({
            "tileX": x,
            "tileY": y,
            "name": nameID,
            "desc": descID
        });
    }

    for(const eventName in events) {
        const {
            id = WorldEvent.INVALID_ID,
            turn = -1,
            round = -1,
            requires = [],
            simulation = [],
            effects = []
        } = events[eventName];
 
        if(id < 0 || id > 0x7fff) {
            console.error("EventID is out of bounds!");
            continue;
        }

        const resolvedTriggers = [];
        const resolvedSimulation = [];
        const resolvedEffects = [];

        for(const sim of simulation) {
            const type = COMPONENT_TYPE[sim.type] ?? COMPONENT_TYPE.NONE;
            let data = null;

            switch(type) {
                case COMPONENT_TYPE.EXPLODE_TILE: {
                    data = {
                        "tileX": WorldMap.OUT_OF_BOUNDS,
                        "tileY": WorldMap.OUT_OF_BOUNDS,
                        "result": TILE_TYPE.NONE
                    };

                    data.tileX = sim.x ?? WorldMap.OUT_OF_BOUNDS;
                    data.tileY = sim.y ?? WorldMap.OUT_OF_BOUNDS;
                    data.result = TILE_TYPE[sim.result] ?? TILE_TYPE.NONE;

                    if(data.result < 0 || data.result >= TILE_TYPE._COUNT) {
                        data.result = TILE_TYPE.NONE;
                    }

                    break;
                }
                case COMPONENT_TYPE.SPAWN_ENTITY: {
                    data = {
                        "entity": this.createEntitySnapshotFromJSON(gameContext, sim.entity)
                    };

                    break;
                }
            }

            if(data !== null) {
                resolvedSimulation.push({
                    "type": type,
                    "data": data
                });
            }
        }

        for(const eff of effects) {
            const type = COMPONENT_TYPE[eff.type] ?? COMPONENT_TYPE.NONE;
            let data = null;

            switch(type) {
                case COMPONENT_TYPE.DIALOGUE: {
                    data = {
                        "dialogue": []
                    };

                    for(const entry of eff.dialogue) {
                        const dialogueEntry = this.createDialogueEntry(entry);

                        data.dialogue.push(dialogueEntry);
                    }

                    break;
                }
                case COMPONENT_TYPE.PLAY_SOUND: {
                    data = {
                        "sound": null
                    };

                    data.sound = eff.sound;
                    break;
                }
                case COMPONENT_TYPE.PLAY_SPRITE: {
                    data = {
                        "sprite": null,
                        "tileX": WorldMap.OUT_OF_BOUNDS,
                        "tileY": WorldMap.OUT_OF_BOUNDS
                    };

                    data.sprite = eff.sprite;
                    data.tileX = eff.x;
                    data.tileY = eff.y;
                    break;
                }
                case COMPONENT_TYPE.PAUSE: {
                    data = {
                        "timeSeconds": 0
                    };

                    data.timeSeconds = eff.time;
                    break;
                }
            }

            if(data !== null) {
                resolvedEffects.push({
                    "type": type,
                    "data": data
                });
            }
        }

        if(turn !== -1) {
            resolvedTriggers.push({
                "type": EVENT_TRIGGER_TYPE.TURN,
                "value": turn
            });
        }

        if(round !== -1) {
            resolvedTriggers.push({
                "type": EVENT_TRIGGER_TYPE.ROUND,
                "value": round
            });
        }

        for(const requiredName of requires) {
            const requiredEvent = events[requiredName];

            if(requiredEvent) {
                const requiredID = requiredEvent.id ?? WorldEvent.INVALID_ID;

                if(requiredID >= 0 && requiredID <= 0x7fff) {
                    resolvedTriggers.push({
                        "type": EVENT_TRIGGER_TYPE.EVENT_COMPLETED,
                        "value": requiredID
                    });
                }
            }
        }

        model.events.push({
            "id": id,
            "triggers": resolvedTriggers,
            "simulation": resolvedSimulation,
            "effects": resolvedEffects
        });
    }
}