import { MAX_TEAMS } from "../constants.js";
import { TEAM_STAT } from "../enums.js";
import { Team } from "./team.js";

export const TeamManager = function() {
    this.teams = [];
    this.alliances = new Uint8Array(MAX_TEAMS * MAX_TEAMS);
    this.losers = new Uint8Array(MAX_TEAMS);
    this.activeTeams = [];
    this.currentIndex = 0;
    this.currentTeam = TeamManager.INVALID_ID;
    this.clientTeam = TeamManager.INVALID_ID;
    this.conclusion = TeamManager.CONCLUSION.NONE;
    this.round = 0;
    this.turn = 0;

    for(let i = 0; i < MAX_TEAMS; i++) {
        this.teams[i] = new Team(i);
    }
} 

TeamManager.INVALID_ID = -1;

TeamManager.CONCLUSION = {
    NONE: 0,
    DRAW: 1,
    LAST_MAN_STANDING_WIN: 2,
    LAST_ALLIANCE_STANDING_WIN: 3,
    OBJECTIVES_COMPLETED_WIN: 4,
    _COUNT: 5
};

TeamManager.prototype.resetTeams = function() {
    for(let i = 0; i < MAX_TEAMS; i++) {
        this.teams[i].reset();
    }
}

TeamManager.prototype.exit = function() {
    this.resetTeams();
    this.activeTeams.length = 0;
    this.conclusion = TeamManager.CONCLUSION.NONE;
    this.turn = 0;
    this.round = 0;
    this.currentTeam = TeamManager.INVALID_ID;
    this.clientTeam = TeamManager.INVALID_ID;
    this.alliances.fill(0);
    this.currentIndex = 0;
}

TeamManager.prototype.getUsedColors = function() {
    const colors = [];

    for(let i = 0; i < MAX_TEAMS; i++) {
        const team = this.teams[i];

        if(team.isReserved) {
            if(!colors.includes(team.color)) {
                colors.push(team.color);
            }
        }
    }

    return colors;
}


TeamManager.prototype.setAlliance = function(teamA, teamB) {
    if(teamA < 0 || teamA >= MAX_TEAMS || teamB < 0 || teamB >= MAX_TEAMS) {
        return false;
    }

    if(teamA === teamB) {
        return false;
    }

    this.alliances[teamA * MAX_TEAMS + teamB] = 1;
    this.alliances[teamB * MAX_TEAMS + teamA] = 1;
    
    return true;
}

TeamManager.prototype.isAlly = function(teamA, teamB) {
    if(teamA < 0 || teamA >= MAX_TEAMS || teamB < 0 || teamB >= MAX_TEAMS) {
        return false;
    }

    if(teamA === teamB) {
        return true;
    }

    return this.alliances[teamA * MAX_TEAMS + teamB] === 1;
}

TeamManager.prototype.isClientTurn = function() {
    return this.currentTeam !== TeamManager.INVALID_ID && this.clientTeam === this.currentTeam;
}

TeamManager.prototype.isCurrent = function(teamID) {
    return this.currentTeam !== TeamManager.INVALID_ID && this.currentTeam === teamID;
}

TeamManager.prototype.getCurrentTeam = function() {
    if(this.currentTeam < 0 || this.currentTeam >= MAX_TEAMS) {
        return null;
    }

    return this.teams[this.currentTeam];
}

TeamManager.prototype.forEachTeam = function(onCall) {
    for(let i = 0; i < MAX_TEAMS; i++) {
        if(this.teams[i].isReserved) {
            onCall(this.teams[i]);
        }
    }
}

TeamManager.prototype.loadAlliance = function(alliance) {
    if(alliance.length < 1) {
        return;
    }

    const teamID = alliance[0];

    for(let i = 1; i < alliance.length; i++) {
        const allyID = alliance[i];

        this.setAlliance(teamID, allyID);
    }
}

TeamManager.prototype.allActiveAllied = function() {
    if(this.activeTeams.length === 0) {
        return false;
    }

    const mainTeamID = this.activeTeams[0];

    for(let i = 1; i < this.activeTeams.length; i++) {
        if(!this.isAlly(mainTeamID, this.activeTeams[i])) {
            return false;
        }
    }

    return true;
}

TeamManager.prototype.activateTeam = function(teamID) {
    if(teamID < 0 || teamID >= MAX_TEAMS) {
        return false;
    }

    if(this.activeTeams.includes(teamID)) {
        return false;
    }

    if(!this.teams[teamID].isReserved) {
        return false;
    }

    this.activeTeams.push(teamID);

    return true;
}

TeamManager.prototype.reserveTeam = function(teamID) {
    if(teamID < 0 || teamID >= MAX_TEAMS) {
        return null;
    }

    const team = this.teams[teamID];

    if(team.isReserved) {
        return null;
    }

    team.isReserved = true;

    return team;
}

TeamManager.prototype.getTeam = function(teamIndex) {
    if(teamIndex < 0 || teamIndex >= MAX_TEAMS) {
        return null;
    }

    return this.teams[teamIndex];
}

TeamManager.prototype.removeActiveTeam = function(teamID) {
    let index = 0;
    let isFound = false;

    for(let i = 0; i < this.activeTeams.length; i++) {
        if(this.activeTeams[i] !== teamID) {
            this.activeTeams[index++] = this.activeTeams[i];
        } else {
            isFound = true;
        }
    }

    if(isFound) {
        console.log("TEAM LOST!", teamID);

        this.activeTeams.length = index;
    }
}

TeamManager.prototype.getActorOf = function(gameContext, teamID) {
    const { world } = gameContext;
    const { actorManager } = world;
    const { actors } = actorManager;

    for(const actor of actors) {
        if(actor.teamID === teamID) {
            return actor;
        }
    }

    return null;
}

TeamManager.prototype.updateActor = function(gameContext) {
    const { world } = gameContext;
    const { actorManager } = world;
    const { actors } = actorManager;

    if(this.currentTeam !== TeamManager.INVALID_ID) {
        for(const actor of actors) {
            if(actor.teamID === this.currentTeam) {
                actorManager.setCurrentActor(gameContext, actor.getID());
                break;
            }
        }
    }
}

TeamManager.prototype.startTurn = function() {
    if(this.currentTeam !== TeamManager.INVALID_ID) {
        this.teams[this.currentTeam].turn++;
    }

    for(let i = 0; i < this.activeTeams.length; i++) {
        this.teams[this.activeTeams[i]].addStatistic(TEAM_STAT.ROUNDS_TAKEN, 1);
    }
}

TeamManager.prototype.endTurn = function() {
    this.currentIndex++;

    if(this.currentIndex >= this.activeTeams.length) {
        this.currentIndex = 0;
        this.round++;
    }

    this.turn++;

    if(this.activeTeams.length !== 0) {
        this.currentTeam = this.activeTeams[this.currentIndex];
    } else {
        this.currentTeam = TeamManager.INVALID_ID;
    }
}

TeamManager.prototype.initialize = function() {
    this.turn = 1;
    this.round = 1;

    if(this.currentIndex < 0 || this.currentIndex >= this.activeTeams.length) {
        this.currentTeam = TeamManager.INVALID_ID;
    } else {
        this.currentTeam = this.activeTeams[this.currentIndex];
    }
}

TeamManager.prototype.loadTeamSnapshot = function(snapshot) {
    const { id } = snapshot;

    if(id < 0 || id >= MAX_TEAMS) {
        return false;
    }

    this.teams[id].load(snapshot);

    return true;
}

TeamManager.prototype.loadTurnSnapshot = function(snapshot) {
    const { team, rounds, turns } = snapshot;

    this.turn = turns;
    this.round = rounds;
    this.currentTeam = team;

    const index = this.activeTeams.indexOf(this.currentTeam);

    if(index !== -1) {
        this.currentIndex = index;
    } else {
        this.currentTeam = TeamManager.INVALID_ID;
        this.currentIndex = 0;
    }
}

TeamManager.prototype.removeLosers = function() {
    let loserCount = 0;

    for(const teamID of this.activeTeams) {
        if(this.teams[teamID].isLoser()) {
            this.losers[loserCount++] = teamID;
        }
    }

    for(let i = 0; i < loserCount; i++) {
        this.removeActiveTeam(this.losers[i]);
    }

    this.refreshOrder();

    return loserCount;
}

/**
 * 
 * @returns {number}
 */
TeamManager.prototype.getFirstWinner = function() {
    for(const teamID of this.activeTeams) {
        const team = this.teams[teamID];
        
        if(team.isWinner()) {
            return teamID;
        }
    }

    return TeamManager.INVALID_ID;
}

TeamManager.prototype.updateConclusion = function() {
    const NO_WINNER = 0;
    const ONE_WINNER = 1;

    switch(this.activeTeams.length) {
        case NO_WINNER: {
            this.conclusion = TeamManager.CONCLUSION.DRAW;
            break;
        }
        case ONE_WINNER: {
            this.conclusion = TeamManager.CONCLUSION.LAST_MAN_STANDING_WIN;
            break;
        }
        default: {
            if(this.allActiveAllied()) {
                this.conclusion = TeamManager.CONCLUSION.LAST_ALLIANCE_STANDING_WIN;
            } else {
                const winnerID = this.getFirstWinner();

                if(winnerID !== TeamManager.INVALID_ID) {
                    this.conclusion = TeamManager.CONCLUSION.OBJECTIVES_COMPLETED_WIN;
                }
            }

            break;
        }
    }
}

TeamManager.prototype.refreshOrder = function() {
    let foundAtIndex = -1;

    //Loop through all active teams and find where the current active one sits.
    for(let i = 0; i < this.activeTeams.length; i++) {
        if(this.currentTeam === this.activeTeams[i]) {
            foundAtIndex = i;
            break;
        }
    }

    //If it has been found, update the current index!
    //If it has not been found, reset the current index and current team!
    if(foundAtIndex !== -1) {
        this.currentIndex = foundAtIndex;
    } else {
        this.currentIndex = 0;
        this.currentTeam = TeamManager.INVALID_ID;
    }
}

TeamManager.prototype.updateStatus = function(gameContext) {
    if(this.conclusion !== TeamManager.CONCLUSION.NONE) {
        return;
    }

    for(const teamID of this.activeTeams) {
        this.teams[teamID].updateStatus(gameContext);
    }

    this.removeLosers();
    this.updateConclusion();

    switch(this.conclusion) {
        case TeamManager.CONCLUSION.DRAW: {
            console.log("DRAW!");
            break;
        }
        case TeamManager.CONCLUSION.LAST_MAN_STANDING_WIN: {
            console.log("LAST MAN STANDING!", this.activeTeams[0]);
            break;
        }
        case TeamManager.CONCLUSION.LAST_ALLIANCE_STANDING_WIN: {
            console.log("LAST ALLIANCE STANDING!", this.activeTeams);
            break;
        }
        case TeamManager.CONCLUSION.OBJECTIVES_COMPLETED_WIN: {
            console.log("TEAM COMPLETED ALL OBJECTIVES!", this.getFirstWinner());
            break;
        }
    }
}