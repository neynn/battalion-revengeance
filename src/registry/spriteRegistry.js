import { Texture } from "../../engine/resources/texture/texture.js";
import { ImageResource } from "../../engine/resources/texture/imageResource.js";
import { SpriteManager } from "../../engine/sprite/spriteManager.js";
import { BattalionEntity } from "../entity/battalionEntity.js";
import { BUILDING_TYPE, COLOR_TYPE, DIRECTION, EFFECT_SPRITE, ENTITY_TYPE, LAYER_TYPE, UNIT_STATE } from "../enums.js";
import { TeamManager } from "../team/teamManager.js";
import { TextureRegistry } from "../../engine/resources/texture/textureRegistry.js";
import { MAX_BUILDINGS, MAX_UNITS } from "../constants.js";

//INFO(neyn): This is hard-coded but I don't really care :)
const BUILDING_NEUTRAL_COLORS = {
    //Base Sprite -> Gray Sprite
    0x661A5E: [68, 86, 65],
    0xAA162C: [128, 102, 104],
    0xE9332E: [177, 173, 123],
    0xFF9085: [238, 225, 156],
    
    //Gold Icon -> Gray Icon
    0x964E38: [35, 59, 84],
    0xE5C234: [95, 111, 101],
    0xFFE975: [125, 153, 138],
    0xFFFFDC: [173, 183, 170]
};

const NO_DEFINITION = -1;
const ALL_SHADES = ENTITY_TYPE._COUNT * DIRECTION._COUNT;
const SPRITES_PER_ENTITY_TYPE = DIRECTION._COUNT * UNIT_STATE._COUNT;
const EFFECTS_PER_ENTITY_TYPE = EFFECT_SPRITE._COUNT;

const ENTITY_EFFECT_COUNT = ENTITY_TYPE._COUNT * EFFECTS_PER_ENTITY_TYPE;
const ENTITY_SPRITE_COUNT = ENTITY_TYPE._COUNT * SPRITES_PER_ENTITY_TYPE;
const BUILDING_SPRITE_COUNT = BUILDING_TYPE._COUNT;

/**
 * 
 * @param {number} type 
 * @param {number} direction 
 * @returns 
 */
const getUnitShadeRegistryIndex = function(type, direction) {
    return type * DIRECTION._COUNT + direction;
}

/**
 * 
 * @param {number} type 
 * @param {number} state 
 * @param {number} direction 
 * @returns 
 */
const getUnitSpriteRegistryIndex = function(type, state, direction) {
    if(type < 0 || type >= ENTITY_TYPE._COUNT) {
        return NO_DEFINITION;
    }

    if(state < 0 || state >= UNIT_STATE._COUNT) {
        return NO_DEFINITION;
    }

    if(direction < 0 || direction >= DIRECTION._COUNT) {
        return NO_DEFINITION;
    }

    return type * SPRITES_PER_ENTITY_TYPE + state * DIRECTION._COUNT + direction;
}


/**
 * 
 * @param {number} type 
 * @returns 
 */
const getBuildingSpriteRegistryIndex = function(type) {
    if(type < 0 || type >= BUILDING_TYPE._COUNT) {
        return NO_DEFINITION;
    }

    return type;
}

/**
 * 
 * @param {number} type 
 * @param {number} effect 
 * @returns 
 */
const getUnitEffectRegistryIndex = function(type, effect) {
    if(type < 0 || type >= ENTITY_TYPE._COUNT) {
        return NO_DEFINITION;
    }

    if(effect < 0 || effect >= EFFECT_SPRITE._COUNT) {
        return NO_DEFINITION;
    }

    return type * EFFECTS_PER_ENTITY_TYPE + effect;
}

const unitEffectNameToRegistryIndex = function(effectName, typeID) {
    switch(effectName) {
        case "death": return getUnitEffectRegistryIndex(typeID, EFFECT_SPRITE.DEATH);
        case "fire": return getUnitEffectRegistryIndex(typeID, EFFECT_SPRITE.FIRE);
        case "heal": return getUnitEffectRegistryIndex(typeID, EFFECT_SPRITE.HEAL);
        default: return NO_DEFINITION;
    }
}

const unitSpriteNameToRegistryIndex = function(spriteName, typeID) {
    switch(spriteName) {
        case "idle_up": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.IDLE, DIRECTION.NORTH);
        case "idle_right": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.IDLE, DIRECTION.EAST);
        case "idle_down": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.IDLE, DIRECTION.SOUTH);
        case "idle_left": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.IDLE, DIRECTION.WEST);
        case "move_up": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.MOVE, DIRECTION.NORTH);
        case "move_right": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.MOVE, DIRECTION.EAST);
        case "move_down": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.MOVE, DIRECTION.SOUTH);
        case "move_left": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.MOVE, DIRECTION.WEST);
        case "fire_up": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.FIRE, DIRECTION.NORTH);
        case "fire_right": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.FIRE, DIRECTION.EAST);
        case "fire_down": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.FIRE, DIRECTION.SOUTH);
        case "fire_left": return getUnitSpriteRegistryIndex(typeID, UNIT_STATE.FIRE, DIRECTION.WEST);
        default: return NO_DEFINITION;
    }
}

export const SpriteRegistry = function() {
    this.shades = [];
    this.shadeResources = new Map();
    this.buildingSprites = new Int16Array(MAX_BUILDINGS);
    this.unitSprites = new Int16Array(MAX_UNITS);

    this.unitEffectSpriteDefinitionRegistry = new Int16Array(ENTITY_EFFECT_COUNT);
    this.unitSpriteDefinitionRegistry = new Int16Array(ENTITY_SPRITE_COUNT);
    this.buildingSpriteDefinitionRegistry = new Int16Array(BUILDING_SPRITE_COUNT);

    this.unitEffectSpriteDefinitionRegistry.fill(NO_DEFINITION);
    this.unitSpriteDefinitionRegistry.fill(NO_DEFINITION);
    this.buildingSpriteDefinitionRegistry.fill(NO_DEFINITION);

    for(let i = 0; i < ALL_SHADES; i++) {
        this.shades[i] = Texture.EMPTY_IMAGE;
    }

    this.resetSprites();
}

SpriteRegistry.prototype.getBuildingSpriteDefinitionID = function(type) {
    const index = getBuildingSpriteRegistryIndex(type);

    if(index === NO_DEFINITION) {
        return NO_DEFINITION;
    }

    return this.buildingSpriteDefinitionRegistry[index];
}

SpriteRegistry.prototype.getUnitSpriteDefinitionID = function(type, state, direction) {
    const index = getUnitSpriteRegistryIndex(type, state, direction);

    if(index === NO_DEFINITION) {
        return NO_DEFINITION;
    }

    return this.unitSpriteDefinitionRegistry[index];
}

SpriteRegistry.prototype.getUnitEffectSpriteDefinitionID = function(type, effect) {
    const index = getUnitEffectRegistryIndex(type, effect);

    if(index === NO_DEFINITION) {
        return NO_DEFINITION;
    }

    return this.unitEffectSpriteDefinitionRegistry[index];
}

SpriteRegistry.prototype.registerBuildingSprites = function(gameContext, buildingTypes) {
    const { spriteManager } = gameContext;

    //Buildings only have one sprite, so their typeID is the index.
    for(const buildingName in buildingTypes) {
        const rBuildingType = buildingTypes[buildingName];
        const rSpriteName = rBuildingType.sprite;
        const typeID = BUILDING_TYPE[buildingName];

        if(typeID !== undefined && rSpriteName !== undefined) {
            this.buildingSpriteDefinitionRegistry[typeID] = spriteManager.getSpriteDefinitionID(rSpriteName);
        }
    }
}

SpriteRegistry.prototype.registerEntitySprites = function(gameContext, entityTypes) {
    const { spriteManager } = gameContext;

    //Preloads default effects.
    const deathID = spriteManager.getSpriteDefinitionID("explosion");
    const fireID = spriteManager.getSpriteDefinitionID("small_attack");
    const healID = spriteManager.getSpriteDefinitionID("supply_attack");

    for(let i = 0; i < ENTITY_TYPE._COUNT; i++) {
        const index = i * EFFECTS_PER_ENTITY_TYPE;

        this.unitEffectSpriteDefinitionRegistry[index + EFFECT_SPRITE.DEATH] = deathID;
        this.unitEffectSpriteDefinitionRegistry[index + EFFECT_SPRITE.FIRE] = fireID;
        this.unitEffectSpriteDefinitionRegistry[index + EFFECT_SPRITE.HEAL] = healID;
    }

    for(const typeName in entityTypes) {
        const typeID = ENTITY_TYPE[typeName] ?? ENTITY_TYPE._INVALID;

        if(typeID < 0 || typeID >= ENTITY_TYPE._COUNT) {
            continue;
        }

        const rEntityType = entityTypes[typeName];
        const rEntitySprites = rEntityType.sprites ?? {};
        const rEntityEffects = rEntityType.effects ?? {};

        for(const spriteName in rEntitySprites) {
            const spriteIndex = unitSpriteNameToRegistryIndex(spriteName, typeID);

            if(spriteIndex !== NO_DEFINITION) {
                this.unitSpriteDefinitionRegistry[spriteIndex] = spriteManager.getSpriteDefinitionID(rEntitySprites[spriteName]);
            }
        }

        for(const effectName in rEntityEffects) {
            const effectIndex = unitEffectNameToRegistryIndex(effectName, typeID);

            if(effectIndex !== NO_DEFINITION) {
                this.unitEffectSpriteDefinitionRegistry[effectIndex] = spriteManager.getSpriteDefinitionID(rEntityEffects[effectName]);
            }
        }

        //If move is not present then idle is used!
        for(let i = 0; i < DIRECTION._COUNT; i++) {
            const idleIndex = getUnitSpriteRegistryIndex(typeID, UNIT_STATE.IDLE, i);
            const moveIndex = getUnitSpriteRegistryIndex(typeID, UNIT_STATE.MOVE, i);
            const idleDefinitionID = this.unitSpriteDefinitionRegistry[idleIndex];
            
            if(this.unitSpriteDefinitionRegistry[moveIndex] === NO_DEFINITION) {
                this.unitSpriteDefinitionRegistry[moveIndex] = idleDefinitionID;
            }

            if(idleDefinitionID !== NO_DEFINITION) {
                const shadeIndex = getUnitShadeRegistryIndex(typeID, i);
                let shadeResource = this.shades[shadeIndex];

                //Prevent duplicate shades.
                if(this.shadeResources.has(idleDefinitionID)) {
                    shadeResource = this.shadeResources.get(idleDefinitionID);
                } else {
                    shadeResource = new ImageResource();

                    this.shadeResources.set(idleDefinitionID, shadeResource);
                }

                this.shades[shadeIndex] = shadeResource;
            }
        }
    }
}

SpriteRegistry.prototype.resetSprites = function() {
    for(let i = 0; i < MAX_BUILDINGS; i++) {
        this.buildingSprites[i] = SpriteManager.INVALID_ID;
    }

    for(let i = 0; i < MAX_UNITS; i++) {
        this.unitSprites[i] = SpriteManager.INVALID_ID;
    }
}

SpriteRegistry.prototype.getShade = function(type, direction) {
    const index = getUnitShadeRegistryIndex(type, direction);

    if(index < 0 || index >= ALL_SHADES) {
        return Texture.EMPTY_IMAGE;
    }

    return this.shades[index];
}

SpriteRegistry.prototype.getBuildingSpriteID = function(index) {
    if(index < 0 || index >= MAX_BUILDINGS) {
        return SpriteManager.INVALID_ID;
    }

    return this.buildingSprites[index];
}

SpriteRegistry.prototype.createBuildingSprite = function(gameContext, building) {
    const { spriteManager } = gameContext;
    const { index } = building;
    const spriteObject = spriteManager.createEmptySprite();
    const spriteIndex = spriteObject.getIndex();

    spriteManager.addToLayer(spriteObject, LAYER_TYPE.BUILDING);

    this.buildingSprites[index] = spriteIndex;
    this.updateBuildingSprite(gameContext, building, spriteIndex);
}

SpriteRegistry.prototype.bufferBuildingSpritesForScenarioStart = function(gameContext, buildingSnapshots) {
    const { teamManager, typeRegistry, spriteManager, textureLoader } = gameContext;
    const usedColors = teamManager.getUsedColors();
    const buildingTypes = [];
    const bufferedTextures = [];

    //We try to find all unique building types!
    for(const { type } of buildingSnapshots) {
        if(!buildingTypes.includes(type)) {
            buildingTypes.push(type);
        }
    }

    for(const typeID of buildingTypes) {
        const definitionID = this.getBuildingSpriteDefinitionID(typeID);
        const textureID = spriteManager.getTextureID(definitionID);

        //We only want to recolor valid textures and do so only once.
        if(textureID === TextureRegistry.INVALID_ID || bufferedTextures.includes(textureID)) {
            continue;
        }

        //Applies the unclaimed building color.
        textureLoader.addRecolorTask(textureID, COLOR_TYPE.BUILDING, BUILDING_NEUTRAL_COLORS);

        for(const colorID of usedColors) {
            //Red is the agreed upon default color, so the recoloration is skipped!
            if(colorID === COLOR_TYPE.RED) {
                continue;
            }

            //Grabs the colorMap and creates a recolor task for the texture.
            const { colorMap } = typeRegistry.getColorType(colorID);

            textureLoader.addRecolorTask(textureID, colorID, colorMap);
        }

        bufferedTextures.push(textureID);
    }
}

SpriteRegistry.prototype.bufferBuildingSpritesForEditor = function(gameContext, colors) {
    const { spriteManager, typeRegistry, textureLoader } = gameContext;
    const bufferedTextures = new Set();

    for(let i = 0; i < BUILDING_SPRITE_COUNT; i++) {
        const definitionID = this.buildingSpriteDefinitionRegistry[i];
        const textureID = spriteManager.getTextureID(definitionID);

        if(textureID !== TextureRegistry.INVALID_ID && !bufferedTextures.has(textureID)) {
            textureLoader.addRecolorTask(textureID, COLOR_TYPE.BUILDING, BUILDING_NEUTRAL_COLORS);

            for(const colorID of colors) {
                if(colorID !== COLOR_TYPE.RED) {
                    const { colorMap } = typeRegistry.getColorType(colorID);

                    textureLoader.addRecolorTask(textureID, colorID, colorMap);
                }
            }

            bufferedTextures.add(textureID);
        }
    }
}

SpriteRegistry.prototype.updateBuildingSprite = function(gameContext, building, spriteIndex) {
    const { spriteManager, teamManager } = gameContext;
    const { teamID, config } = building;
    const definitionID = this.getBuildingSpriteDefinitionID(config.id); 

    if(definitionID === NO_DEFINITION) {
        return;
    }

    if(teamID === TeamManager.INVALID_ID) {
        spriteManager.updateSprite(spriteIndex, definitionID, COLOR_TYPE.BUILDING);
    } else {
        const { color } = teamManager.getTeam(teamID);

        spriteManager.updateSprite(spriteIndex, definitionID, color);
    }
}

SpriteRegistry.prototype.getEntitySpriteID = function(index) {
    if(index < 0 || index >= MAX_UNITS) {
        return SpriteManager.INVALID_ID;
    }

    return this.unitSprites[index];
}

SpriteRegistry.prototype.destroyEntitySprite = function(gameContext, entity) {
    const { spriteManager } = gameContext;
    const { index } = entity;
    const spriteID = this.getEntitySpriteID(index);

    spriteManager.destroySprite(spriteID);

    this.unitSprites[index] = SpriteManager.INVALID_ID;
}

SpriteRegistry.prototype.createEntitySprite = function(gameContext, entity) {
    const { teamManager, spriteManager } = gameContext;
    const { teamID, config, index } = entity;
    const { id } = config;
    const { color } = teamManager.getTeam(teamID);
    const visualSprite = spriteManager.createEmptySprite();

    if(index >= 0 && index < MAX_UNITS) {
        this.unitSprites[index] = visualSprite.getIndex();
        this.bufferEntitySprites(gameContext, id, color);
        this.bufferEntityShades(gameContext, id);
        this.updateEntitySprite(gameContext, entity);
    }
}

SpriteRegistry.prototype.updateEntitySprite = function(gameContext, entity) {
    const { spriteManager, typeRegistry, textureLoader } = gameContext;
    const { state, config, index, direction } = entity;
    const spriteID = this.getEntitySpriteID(index);

    if(spriteID === SpriteManager.INVALID_ID) {
        return;
    }

    const sprite = spriteManager.getSprite(spriteID);
    const spriteTypeID = this.getUnitSpriteDefinitionID(config.id, state, direction);

    if(spriteTypeID !== NO_DEFINITION) {
        const textureID = spriteManager.getTextureID(spriteTypeID);
        const { color } = entity.getTeam(gameContext);

        if(color !== COLOR_TYPE.RED) {
            const { colorMap } = typeRegistry.getColorType(color);

            textureLoader.addRecolorTask(textureID, color, colorMap);
        }

        spriteManager.updateSprite(spriteID, spriteTypeID, color);
    }

    if(state === UNIT_STATE.FIRE) {
        sprite.lock();
    } else {
        sprite.unlock();
    }
}

SpriteRegistry.prototype.bufferEntityShades = function(gameContext, typeID) {
    if(typeID < 0 || typeID >= ENTITY_TYPE._COUNT) {
        return;
    }

    const { spriteManager, textureLoader } = gameContext;

    for(let i = 0; i < DIRECTION._COUNT; i++) {
        const idleIndex = getUnitSpriteRegistryIndex(typeID, UNIT_STATE.IDLE, i);
        const idleID = this.unitSpriteDefinitionRegistry[idleIndex];
        const shade = this.shadeResources.get(idleID);

        if(shade && shade.state === ImageResource.STATE.EMPTY) {
            const definition = spriteManager.getDefinition(idleID);

            if(definition && definition.frameCount > 0) {
                textureLoader.addShadeTask(definition.texture.id, definition.frames[0], shade);
            }
        } 
    }
}

SpriteRegistry.prototype.bufferEntitySprites = function(gameContext, typeID, colorID) {
    if(typeID < 0 || typeID >= ENTITY_TYPE._COUNT) {
        return;
    }
    
    const { spriteManager, typeRegistry, textureLoader } = gameContext;

    if(colorID !== COLOR_TYPE.RED) {
        const { colorMap } = typeRegistry.getColorType(colorID);
        
        for(let i = 0; i < UNIT_STATE._COUNT; i++) {
            for(let j = 0; j < DIRECTION._COUNT; j++) {
                const spriteTypeID = this.getUnitSpriteDefinitionID(typeID, i, j);
                const textureID = spriteManager.getTextureID(spriteTypeID);

                textureLoader.addRecolorTask(textureID, colorID, colorMap);
            }
        }
    }
}

SpriteRegistry.prototype.clearSprites = function(gameContext) {
    const { spriteManager } = gameContext;

    for(let i = 0; i < MAX_UNITS; i++) {
        const spriteID = this.unitSprites[i];

        if(spriteID !== SpriteManager.INVALID_ID) {
            spriteManager.destroySprite(spriteID);

            this.unitSprites[i] = SpriteManager.INVALID_ID;
        }
    }

    for(let i = 0; i < MAX_BUILDINGS; i++) {
        const spriteID = this.buildingSprites[i];

        if(spriteID !== SpriteManager.INVALID_ID) {
            spriteManager.destroySprite(spriteID);

            this.buildingSprites[i] = SpriteManager.INVALID_ID;
        }
    }
}

SpriteRegistry.prototype.exit = function(gameContext) {
    this.shadeResources.forEach(resource => resource.clear());
    this.clearSprites(gameContext);
}