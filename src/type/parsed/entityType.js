import { UNIT_HYBRID_ENABLED, UNIT_MAX_JAMMER_RANGE, UNIT_MAX_MOVE_COST, UNIT_MAX_TRAITS, UNIT_MIN_JAMMER_RANGE } from "../../constants.js";
import { ARMOR_TYPE, ATTACK_TYPE, DIRECTION, JAMMER_FLAG, MINE_TYPE, MOVEMENT_TYPE, RANGE_TYPE, SHOP_TYPE, TRAIT_TYPE, TRANSPORT_TYPE, WEAPON_TYPE } from "../../enums.js";
import { mapMovementToCategory } from "../../enumHelpers.js";
import { TILE_HEIGHT, TILE_WIDTH } from "../../../engine/engine_constants.js";

const getRangeType = function(minRange, maxRange) {
    if(maxRange > 1) {
        if(minRange === 1 && UNIT_HYBRID_ENABLED) {
            return RANGE_TYPE.HYBRID;
        }

        return RANGE_TYPE.RANGE;
    }

    if(minRange === 1) {
        return RANGE_TYPE.MELEE;
    }

    //Used to be NONE, but 0 range gets treated as melee now!
    return RANGE_TYPE.MELEE;
}

export const EntityType = function(id) {
    this.id = id;
    this.dimX = 1;
    this.dimY = 1;
    this.name = "MISSING_NAME_ENTITY";
    this.desc = "MISSING_DESC_ENTITY";
    this.health = 1;
    this.damage = 0;
    this.weaponType = WEAPON_TYPE.NONE;
    this.movementType = MOVEMENT_TYPE.STATIONARY;
    this.armorType = ARMOR_TYPE.NONE;
    this.movementRange = 0;
    this.speedX = 4 * TILE_WIDTH;
    this.speedY = 4 * TILE_HEIGHT;
    this.jammerRange = 1;
    this.minRange = 1;
    this.maxRange = 1;
    this.streamRange = 1;
    this.cost = 0;
    this.traits = [];
    this.allowedTransports = [TRANSPORT_TYPE.BARGE, TRANSPORT_TYPE.PELICAN, TRANSPORT_TYPE.STORK];
    this.category = mapMovementToCategory(this.movementType);
    this.rangeType = getRangeType(this.minRange, this.maxRange);
    this.shop = SHOP_TYPE.NONE;
}

EntityType.prototype.load = function(config, DEBUG_NAME) {
    const {
        dimX = 1,
        dimY = 1,
        health = 1,
        damage = 0,
        weaponType = "NONE",
        armorType = "NONE",
        movementRange = 0,
        movementType = "STATIONARY",
        movementSpeed = 4,
        jammerRange = 1,
        minRange = 1,
        maxRange = 1,
        streamRange = 1,
        cost = 0,
        shop = "NONE",
        desc = "MISSING_DESC_ENTITY",
        name = "MISSING_NAME_ENTITY",
        traits = [],
        transport = []
        //sounds = {}, Used in SoundRegistry
        //sprites = {}, Used in SpriteRegistry
        //effects = {} Used in SpriteRegistry
    } = config;

    this.dimX = dimX;
    this.dimY = dimY;
    this.desc = desc;
    this.name = name;
    this.health = health;
    this.damage = damage;
    this.weaponType = WEAPON_TYPE[weaponType] ?? WEAPON_TYPE.NONE;
    this.movementType = MOVEMENT_TYPE[movementType] ?? MOVEMENT_TYPE.STATIONARY;
    this.armorType = ARMOR_TYPE[armorType] ?? ARMOR_TYPE.NONE;
    this.shop = SHOP_TYPE[shop] ?? SHOP_TYPE.NONE;
    this.movementRange = movementRange;
    this.speedX = movementSpeed * TILE_WIDTH;
    this.speedY = movementSpeed * TILE_HEIGHT;
    this.jammerRange = jammerRange;
    this.streamRange = streamRange;
    this.cost = cost;
    this.minRange = minRange;
    this.maxRange = maxRange;

    if(this.maxRange < this.minRange) {
        this.maxRange = this.minRange;
    }

    if(this.jammerRange < UNIT_MIN_JAMMER_RANGE) {
        this.jammerRange = UNIT_MIN_JAMMER_RANGE;
    } else if(this.jammerRange > UNIT_MAX_JAMMER_RANGE) {
        this.jammerRange = UNIT_MAX_JAMMER_RANGE;
    }

    if(this.movementRange >= UNIT_MAX_MOVE_COST) {
        this.movementRange = UNIT_MAX_MOVE_COST;
    }

    this.category = mapMovementToCategory(this.movementType);
    this.rangeType = getRangeType(this.minRange, this.maxRange);

    for(const traitID of traits) {
        const index = TRAIT_TYPE[traitID];

        if(index !== undefined) {
            this.traits.push(index);
        }
    }

    for(const transportID of transport) {
        const index = TRANSPORT_TYPE[transportID];

        if(index !== undefined) {
            this.allowedTransports.push(index);
        }
    }

    if(this.traits.length > UNIT_MAX_TRAITS) {
        this.traits.length = UNIT_MAX_TRAITS;

        console.warn(`${DEBUG_NAME}: More than ${UNIT_MAX_TRAITS} traits detected!`);
    }
}

EntityType.prototype.hasTrait = function(traitID) {
    for(let i = 0; i < this.traits.length; i++) {
        if(this.traits[i] === traitID) {
            return true;
        }
    }

    return false;
}

EntityType.prototype.hasTransport = function(transportID) {
    for(let i = 0; i < this.allowedTransports.length; i++) {
        if(this.allowedTransports[i] === transportID) {
            return true;
        }
    }

    return false; 
}

EntityType.prototype.getJammerFlags = function() {
    let flags = JAMMER_FLAG.NONE;

    //JAMMER also blocks airspace traffic.
    if(this.hasTrait(TRAIT_TYPE.JAMMER)) {
        flags |= JAMMER_FLAG.RADAR;
        flags |= JAMMER_FLAG.AIRSPACE_BLOCKED;
    }

    if(this.hasTrait(TRAIT_TYPE.SONAR)) {
        flags |= JAMMER_FLAG.SONAR;
    }

    return flags;
}

EntityType.prototype.getCloakFlag = function() {
    //The returned flags need to be unset in a jammer field, otherwise cloaking will not work.
    if(this.hasTrait(TRAIT_TYPE.STEALTH)) {
        if(this.hasTrait(TRAIT_TYPE.SUBMERGED)) {
            return JAMMER_FLAG.SONAR;
        }

        return JAMMER_FLAG.RADAR;
    }

    return JAMMER_FLAG.NONE;
}

EntityType.prototype.getAttackType = function() {
    if(this.hasTrait(TRAIT_TYPE.DISPERSION) || this.hasTrait(TRAIT_TYPE.JUDGEMENT)) {
        return ATTACK_TYPE.DISPERSION;
    }

    if(this.hasTrait(TRAIT_TYPE.STREAMBLAST)) {
        return ATTACK_TYPE.STREAMBLAST;
    }

    return ATTACK_TYPE.REGULAR;
}