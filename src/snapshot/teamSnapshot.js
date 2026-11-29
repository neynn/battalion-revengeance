import { TEAM_STAT } from "../enums.js";
import { Objective } from "../team/objective/objective.js";
import { Team } from "../team/team.js";
import { TeamManager } from "../team/teamManager.js";

export const createTeamSnapshot = function() {
    const stats = [];

    for(let i = 0; i < TEAM_STAT._COUNT; i++) {
        stats[i] = 0;
    }

    return {
        "id": TeamManager.INVALID_ID,
        "status": Team.STATUS.IDLE,
        "cash": 0,
        "stats": stats,
        "turn": 0,
        "objectives": []
    }
}

export const createObjectiveSnapshot = function() {
    return {
        "id": Objective.INVALID_ID,
        "status": Objective.STATUS.IDLE
    }
}