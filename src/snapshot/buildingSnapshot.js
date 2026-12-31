import { BUILDING_TYPE, SHOP_TYPE } from "../enums.js";
import { TextRegistry } from "../registry/textRegistry.js";
import { ScenarioModel } from "../scenario/scenarioModel.js";
import { TeamManager } from "../team/teamManager.js";

export const createBuildingSnapshot = function() {
    return {
        "type": BUILDING_TYPE.COMMAND_CENTER,
        "teamID": TeamManager.INVALID_ID,
        "tileX": -1,
        "tileY": -1,
        "id": ScenarioModel.NO_CUSTOM_ID,
        "desc": TextRegistry.NO_ENTRY,
        "name": TextRegistry.NO_ENTRY,
        "totalGeneratedCash": 0,
        "shop": SHOP_TYPE.NONE
    }
}