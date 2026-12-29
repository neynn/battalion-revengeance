import { DEFAULT_SCENARIO_MUSIC } from "../constants.js";
import { CLIMATE_TYPE, OBJECTIVE_TYPE } from "../enums.js";
import { CaptureObjective } from "../team/objective/types/capture.js";
import { DefeatObjective } from "../team/objective/types/defeat.js";
import { DefendObjective } from "../team/objective/types/defend.js";
import { ProtectObjective } from "../team/objective/types/protect.js";
import { SurviveObjective } from "../team/objective/types/survive.js";
import { TimeLimitObjective } from "../team/objective/types/timeLimit.js";

export const ScenarioModel = function(id) {
    this.id = id;
    this.client = null;
    this.music = DEFAULT_SCENARIO_MUSIC;
    this.playlist = null;
    this.climate = CLIMATE_TYPE.TEMPERATE;
    this.teams = [];
    this.order = [];
    this.entities = [];
    this.mines = [];
    this.buildings = [];
    this.objectives = [];
    this.prelogue = [];
    this.postlogue = [];
    this.defeat = [];
    this.events = [];
    this.localization = [];
    this.alliances = [];
    this.text = [];
    this.maxPlayers = 0;
    this.minPlayers = 0;

    this.mapWidth = 0;
    this.mapHeight = 0;
    this.mapData = [];
    this.doShuffle = true;
}

ScenarioModel.INVALID_CUSTOM_ID = -1;

ScenarioModel.prototype.createObjective = function(objectiveID) {
    for(const { id, type, data } of this.objectives) {
        if(id === objectiveID) {
            switch(type) {
                case OBJECTIVE_TYPE.DEFEAT: return new DefeatObjective(data);
                case OBJECTIVE_TYPE.PROTECT: return new ProtectObjective(data);
                case OBJECTIVE_TYPE.CAPTURE: return new CaptureObjective(data);
                case OBJECTIVE_TYPE.DEFEND: return new DefendObjective(data);
                case OBJECTIVE_TYPE.SURVIVE: return new SurviveObjective(data);
                case OBJECTIVE_TYPE.TIME_LIMIT: return new TimeLimitObjective(data);
            }
        }
    }

    //Will probably never get returned.
    return null;
}