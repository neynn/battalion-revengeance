import { MAX_SHAPES_PER_TILE } from "../../../engine/engine_constants.js";
import { CLIMATE_TYPE, MINE_CATEGORY, MOVEMENT_TYPE, TERRAIN_TYPE, TILE_SHAPE, TILE_TYPE } from "../../enums.js";

const ShapeConfig = function() {
    this.shapeID = TILE_SHAPE.NONE;
    this.allowRandom = false;
    this.allowUnfoldInEditor = false;
}

export const TileType = function(id) {
    this.id = id;
    this.name = "MISSING_NAME_TILE";
    this.desc = "MISSING_DESC_TILE";
    this.climate = CLIMATE_TYPE.NONE;
    this.resources = 0;
    this.terrain = [];
    this.allowedMines = [];
    this.passability = [];
    this.shapes = [];
    this.oreDowngradeResult = TILE_TYPE.NONE;
    this.explodeResult = TILE_TYPE.NONE;
    this.isLoaded = false;

    for(let i = 0; i < MOVEMENT_TYPE._COUNT; i++) {
        this.passability[i] = -1;
    }

    for(let i = 0; i < MAX_SHAPES_PER_TILE; i++) {
        this.shapes[i] = new ShapeConfig();
    }
}

TileType.prototype.load = function(config, DEBUG_NAME) {
    if(this.isLoaded) {
        console.warn(`TileType ${this.id} has already been loaded!`);
        return;
    }

    const MAX_TERRAIN = 4;

    const {
        name = "MISSING_NAME_TILE",
        desc = "MISSING_DESC_TILE",
        climate = "NONE",
        terrain = [],
        passability = {},
        allowedMines = [],
        resources = 0,
        allowRandomBase = false,
        allowRandomDeco = false,
        allowRandomTop = false,
        allowUnfoldBase = false,
        allowUnfoldDeco = false,
        allowUnfoldTop = false,
        baseShape = "NONE",
        decoShape = "NONE",
        topShape = "NONE",
        oreDowngradeResult = "NONE",
        explodeResult = "NONE"
    } = config;

    this.name = name;
    this.desc = desc;
    this.climate = CLIMATE_TYPE[climate] ?? CLIMATE_TYPE.NONE;
    this.oreDowngradeResult = TILE_TYPE[oreDowngradeResult] ?? TILE_TYPE.NONE;
    this.explodeResult = TILE_TYPE[explodeResult] ?? TILE_TYPE.NONE;

    this.shapes[0].allowRandom = allowRandomBase;
    this.shapes[0].shapeID = TILE_SHAPE[baseShape] ?? TILE_SHAPE.NONE;
    this.shapes[0].allowUnfoldInEditor = allowUnfoldBase;
    this.shapes[1].allowRandom = allowRandomDeco;
    this.shapes[1].shapeID = TILE_SHAPE[decoShape] ?? TILE_SHAPE.NONE;
    this.shapes[1].allowUnfoldInEditor = allowUnfoldDeco;
    this.shapes[2].allowRandom = allowRandomTop;
    this.shapes[2].shapeID = TILE_SHAPE[topShape] ?? TILE_SHAPE.NONE;
    this.shapes[2].allowUnfoldInEditor = allowUnfoldTop;
    this.resources = Math.floor(resources);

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

    this.isLoaded = true;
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