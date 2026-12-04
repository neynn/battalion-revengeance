import { CLIMATE_TYPE, MINE_CATEGORY, MOVEMENT_TYPE, TERRAIN_TYPE } from "../../enums.js";

export const TileType = function(id) {
    this.id = id;
    this.name = "MISSING_NAME_TILE";
    this.desc = "MISSING_DESC_TILE";
    this.climate = CLIMATE_TYPE.NONE;
    this.resources = 0;
    this.terrain = [];
    this.allowedMines = [];
    this.passability = [];
    this.canExplode = false;
    this.zLevel = 0;
    
    for(let i = 0; i < MOVEMENT_TYPE._COUNT; i++) {
        this.passability[i] = -1;
    }
}

TileType.prototype.load = function(config, DEBUG_NAME) {
    const MAX_TERRAIN = 4;

    const {
        name = "MISSING_NAME_TILE",
        desc = "MISSING_DESC_TILE",
        climate = "NONE",
        terrain = [],
        passability = {},
        allowedMines = [],
        canExplode = false,
        resources = 0,
        zLevel = 0
    } = config;

    this.name = name;
    this.desc = desc;
    this.zLevel = zLevel;
    this.climate = CLIMATE_TYPE[climate] ?? CLIMATE_TYPE.NONE;
    this.resources = Math.floor(resources);
    this.canExplode = canExplode;

    if(this.resources < 0) {
        this.resources = 0;
    }

    if(passability['*'] !== undefined) {
        const defaultPassability = passability['*'];

        for(let i = 0; i < MOVEMENT_TYPE._COUNT; i++) {
            this.passability[i] = defaultPassability;
        }
    }

    for(const typeID in passability) {
        const index = MOVEMENT_TYPE[typeID];

        if(index !== undefined) {
            this.passability[index] = passability[typeID];
        }
    }

    for(const mineType of allowedMines) {
        const mineID = MINE_CATEGORY[mineType];

        if(mineID !== undefined) {
            this.allowedMines.push(mineID);
        } else {
            console.warn(`${DEBUG_NAME}: Unknown mine category! [MineCategory:${mineType}]`);
        }
    }

    for(const terrainID of terrain) {
        const index = TERRAIN_TYPE[terrainID];

        if(index !== undefined) {
            this.terrain.push(index);
        } else {
            console.warn(`${DEBUG_NAME}: Terrain ${terrainID} does not exist!`);
        }
    }

    if(this.terrain.length > MAX_TERRAIN) {
        this.terrain.length = MAX_TERRAIN;

        console.warn(`${DEBUG_NAME}: More than ${MAX_TERRAIN} terrains detected!`);
    }
}

TileType.prototype.hasTerrain = function(terrainID) {
    for(let i = 0; i < this.terrain.length; i++) {
        if(this.terrain[i] === terrainID) {
            return true;
        }
    }

    return false;
}

TileType.prototype.allowsMine = function(mineType) {
    for(let i = 0; i < this.allowedMines.length; i++) {
        if(this.allowedMines[i] === mineType) {
            return true;
        }
    }

    return false;
}

TileType.prototype.getPassabilityCost = function(movementType) {
    if(movementType < 0 || movementType >= MOVEMENT_TYPE._COUNT) {
        return -1;
    }

    return this.passability[movementType];
}